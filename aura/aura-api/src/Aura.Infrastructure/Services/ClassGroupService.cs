using Microsoft.EntityFrameworkCore;
using Aura.Application.DTOs.Classes;
using Aura.Application.Services;
using Aura.Domain.Entities;
using Aura.Infrastructure.Data;

namespace Aura.Infrastructure.Services;

public class ClassGroupService : IClassGroupService
{
    private readonly AuraDbContext _context;

    public ClassGroupService(AuraDbContext context)
    {
        _context = context;
    }

    private static string NormalizeFrequency(string? frequency)
    {
        var f = (frequency ?? "weekly").Trim().ToLowerInvariant();
        return f is "biweekly" or "monthly" ? f : "weekly";
    }

    private static bool MatchesScheduleFrequency(DateTime date, int dayOfWeek, DateTime validFrom, DateTime? validUntil, string frequency)
    {
        if ((int)date.DayOfWeek != dayOfWeek)
            return false;

        if (date.Date < validFrom.Date)
            return false;

        if (validUntil.HasValue && date.Date > validUntil.Value.Date)
            return false;

        var freq = NormalizeFrequency(frequency);
        if (freq == "weekly")
            return true;

        var daysOffset = (dayOfWeek - (int)validFrom.Date.DayOfWeek + 7) % 7;
        var firstOccurrence = validFrom.Date.AddDays(daysOffset);
        if (date.Date < firstOccurrence)
            return false;

        if (freq == "biweekly")
        {
            var diffDays = (int)Math.Round((date.Date - firstOccurrence).TotalDays);
            return diffDays >= 0 && (diffDays % 14 == 0);
        }

        if (freq == "monthly")
        {
            var targetWeekIndex = (firstOccurrence.Day - 1) / 7;
            var currentWeekIndex = (date.Day - 1) / 7;
            if (targetWeekIndex >= 4 && date.AddDays(7).Month != date.Month)
            {
                return currentWeekIndex == 3 || currentWeekIndex == 4;
            }
            return currentWeekIndex == targetWeekIndex;
        }

        return true;
    }

    private async Task<HashSet<DateTime>> GetProfessorHolidayDatesAsync(Guid professorId)
    {
        var holidays = await _context.Holidays
            .AsNoTracking()
            .Where(h => h.ProfessorId == professorId && !h.IsDeleted)
            .ToListAsync();

        var holidayDates = new HashSet<DateTime>();
        foreach (var h in holidays)
        {
            if (h.Date.HasValue) holidayDates.Add(h.Date.Value.Date);
            if (h.IsVacationPeriod && h.VacationStart.HasValue && h.VacationEnd.HasValue)
            {
                for (var d = h.VacationStart.Value.Date; d <= h.VacationEnd.Value.Date; d = d.AddDays(1))
                    holidayDates.Add(d);
            }
        }
        return holidayDates;
    }

    private async Task<(Dictionary<(Guid GroupId, Guid StudentId), double> PerStudent, Dictionary<Guid, double> PerGroup)>
        GetClassGroupGradesAsync(List<Guid> groupIds)
    {
        var perStudent = new Dictionary<(Guid, Guid), double>();
        var perGroup = new Dictionary<Guid, double>();
        if (groupIds.Count == 0) return (perStudent, perGroup);

        var onlineGrades = await _context.StudentActivities
            .AsNoTracking()
            .Where(a => a.ClassGroupId != null && groupIds.Contains(a.ClassGroupId.Value) && a.Status == "completed" && a.Grade != null)
            .Select(a => new { GroupId = a.ClassGroupId!.Value, a.StudentId, Grade = a.Grade!.Value, a.MaxGrade })
            .ToListAsync();

        var examGrades = await _context.Exams
            .AsNoTracking()
            .Where(e => e.ClassGroupId != null && groupIds.Contains(e.ClassGroupId.Value) && e.Grade != null)
            .Select(e => new { GroupId = e.ClassGroupId!.Value, e.StudentId, Grade = e.Grade!.Value, e.MaxGrade })
            .ToListAsync();

        var exerciseGrades = await _context.Exercises
            .AsNoTracking()
            .Where(e => e.ClassGroupId != null && groupIds.Contains(e.ClassGroupId.Value) && e.Grade != null)
            .Select(e => new { GroupId = e.ClassGroupId!.Value, e.StudentId, Grade = e.Grade!.Value, e.MaxGrade })
            .ToListAsync();

        var allNormalized = onlineGrades
            .Concat(examGrades)
            .Concat(exerciseGrades)
            .Select(x =>
            {
                var max = x.MaxGrade > 0 ? (double)x.MaxGrade : 10.0;
                return new { x.GroupId, x.StudentId, Normalized = ((double)x.Grade / max) * 10.0 };
            })
            .ToList();

        perStudent = allNormalized
            .GroupBy(x => (x.GroupId, x.StudentId))
            .ToDictionary(g => g.Key, g => Math.Round(g.Average(x => x.Normalized), 1));

        perGroup = allNormalized
            .GroupBy(x => x.GroupId)
            .ToDictionary(g => g.Key, g => Math.Round(g.Average(x => x.Normalized), 1));

        return (perStudent, perGroup);
    }

    private static int ComputeAttendanceRate(IEnumerable<Lesson> lessons)
    {
        var counted = lessons.Where(l => !l.IsDeleted && (l.Status == "completed" || l.Status == "cancelled")).ToList();
        if (counted.Count == 0) return 100;
        var completed = counted.Count(l => l.Status == "completed");
        return (int)Math.Round((double)completed / counted.Count * 100);
    }

    public async Task<List<ClassGroupResponseDto>> GetByProfessorIdAsync(Guid professorId)
    {
        var groups = await _context.ClassGroups
            .AsNoTracking()
            .Include(g => g.Subject)
            .Include(g => g.Level)
            .Include(g => g.Members)
                .ThenInclude(m => m.Student)
                    .ThenInclude(s => s.Subject)
            .Include(g => g.Members)
                .ThenInclude(m => m.Student)
                    .ThenInclude(s => s.Level)
            .Where(g => g.ProfessorId == professorId)
            .OrderBy(g => g.Name)
            .ToListAsync();

        var groupIds = groups.Select(g => g.Id).ToList();
        var (perStudentGrades, perGroupGrades) = await GetClassGroupGradesAsync(groupIds);

        var groupLessons = await _context.Lessons
            .AsNoTracking()
            .Where(l => l.ClassGroupId != null && groupIds.Contains(l.ClassGroupId.Value) && !l.IsDeleted)
            .ToListAsync();

        var lessonsByGroup = groupLessons
            .GroupBy(l => l.ClassGroupId!.Value)
            .ToDictionary(g => g.Key, g => g.ToList());

        var result = new List<ClassGroupResponseDto>();
        foreach (var group in groups)
        {
            var validMembers = group.Members
                .Where(m => m.Student != null && !m.Student.IsDeleted)
                .OrderBy(m => m.Student.Name)
                .ToList();

            var gLessons = lessonsByGroup.TryGetValue(group.Id, out var gl) ? gl : new List<Lesson>();
            var groupAttendance = ComputeAttendanceRate(gLessons);

            var memberDtos = validMembers.Select(m => new ClassGroupMemberDto
            {
                StudentId = m.StudentId,
                Name = m.Student.Name,
                PhotoUrl = m.Student.PhotoUrl,
                IsActive = m.Student.IsActive,
                SubjectName = m.Student.Subject?.Name,
                LevelName = m.Student.Level?.Name,
                AttendanceRate = ComputeAttendanceRate(gLessons.Where(l => l.StudentId == m.StudentId)),
                AverageGrade = perStudentGrades.TryGetValue((group.Id, m.StudentId), out var avg) ? avg : null,
                JoinedAt = m.JoinedAt
            }).ToList();

            double? groupAvgGrade = perGroupGrades.TryGetValue(group.Id, out var gAvg) ? gAvg : null;

            result.Add(new ClassGroupResponseDto
            {
                Id = group.Id,
                ProfessorId = group.ProfessorId,
                SubjectId = group.SubjectId,
                LevelId = group.LevelId,
                Name = group.Name,
                Description = group.Description,
                SubjectName = group.Subject?.Name,
                LevelName = group.Level?.Name,
                IsActive = group.IsActive,
                MembersCount = memberDtos.Count,
                AttendanceRate = groupAttendance,
                AverageGrade = groupAvgGrade,
                MembersPreview = memberDtos.Take(5).ToList(),
                CreatedAt = group.CreatedAt
            });
        }

        return result;
    }

    public async Task<ClassGroupDetailDto> GetDetailAsync(Guid id, Guid professorId)
    {
        var group = await _context.ClassGroups
            .AsNoTracking()
            .Include(g => g.Subject)
            .Include(g => g.Level)
            .Include(g => g.Members)
                .ThenInclude(m => m.Student)
                    .ThenInclude(s => s.Subject)
            .Include(g => g.Members)
                .ThenInclude(m => m.Student)
                    .ThenInclude(s => s.Level)
            .Include(g => g.Members)
                .ThenInclude(m => m.Student)
                    .ThenInclude(s => s.Lessons.Where(l => !l.IsDeleted))
            .FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");

        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var validMembers = group.Members
            .Where(m => m.Student != null && !m.Student.IsDeleted)
            .OrderBy(m => m.Student.Name)
            .ToList();

        var (perStudentGrades, perGroupGrades) = await GetClassGroupGradesAsync(new List<Guid> { id });

        // 1. Lessons grouped by GroupLessonId
        var rawLessons = await _context.Lessons
            .AsNoTracking()
            .Include(l => l.Student)
            .Where(l => l.ClassGroupId == id && !l.IsDeleted)
            .OrderByDescending(l => l.ScheduledAt)
            .ToListAsync();

        var memberDtos = validMembers.Select(m => new ClassGroupMemberDto
        {
            StudentId = m.StudentId,
            Name = m.Student.Name,
            PhotoUrl = m.Student.PhotoUrl,
            IsActive = m.Student.IsActive,
            SubjectName = m.Student.Subject?.Name,
            LevelName = m.Student.Level?.Name,
            AttendanceRate = ComputeAttendanceRate(rawLessons.Where(l => l.StudentId == m.StudentId)),
            AverageGrade = perStudentGrades.TryGetValue((id, m.StudentId), out var avg) ? avg : null,
            JoinedAt = m.JoinedAt
        }).ToList();

        var groupedLessons = rawLessons
            .GroupBy(l => l.GroupLessonId ?? l.Id)
            .Select(g =>
            {
                var ordered = g.OrderBy(x => x.Student?.Name).ToList();
                var first = ordered.First();
                var presentCount = ordered.Count(x => x.Status == "completed");
                var absentCount = ordered.Count(x => x.Status == "cancelled");
                var derivedStatus = ordered.Any(x => x.Status == "holiday")
                    ? "holiday"
                    : presentCount > 0
                        ? "completed"
                        : ordered.All(x => x.Status == "cancelled")
                            ? "cancelled"
                            : "scheduled";

                return new ClassGroupLessonDto
                {
                    GroupLessonId = g.Key,
                    ClassGroupId = id,
                    Title = first.Title,
                    ScheduledAt = first.ScheduledAt,
                    DurationMinutes = first.DurationMinutes,
                    Status = derivedStatus,
                    Notes = first.Notes,
                    PresentCount = presentCount,
                    AbsentCount = absentCount,
                    TotalCount = ordered.Count,
                    Attendances = ordered.Select(x => new ClassGroupLessonAttendanceDto
                    {
                        LessonId = x.Id,
                        StudentId = x.StudentId,
                        StudentName = x.Student?.Name ?? "Aluno",
                        StudentPhotoUrl = x.Student?.PhotoUrl,
                        Status = x.Status
                    }).ToList()
                };
            })
            .OrderByDescending(l => l.ScheduledAt)
            .ToList();

        // 2. Schedules grouped by GroupScheduleId
        var rawSchedules = await _context.Schedules
            .AsNoTracking()
            .Where(s => s.ClassGroupId == id && !s.IsDeleted)
            .OrderBy(s => s.DayOfWeek)
            .ThenBy(s => s.StartTime)
            .ToListAsync();

        var groupedSchedules = rawSchedules
            .GroupBy(s => s.GroupScheduleId ?? s.Id)
            .Select(g =>
            {
                var first = g.First();
                return new ClassGroupScheduleDto
                {
                    GroupScheduleId = g.Key,
                    ClassGroupId = id,
                    DayOfWeek = first.DayOfWeek,
                    StartTime = first.StartTime.ToString(@"hh\:mm"),
                    EndTime = first.EndTime.ToString(@"hh\:mm"),
                    Frequency = first.Frequency,
                    IsRecurring = first.IsRecurring,
                    ValidFrom = first.ValidFrom,
                    ValidUntil = first.ValidUntil,
                    StudentCount = g.Count()
                };
            })
            .OrderBy(s => s.DayOfWeek)
            .ThenBy(s => s.StartTime)
            .ToList();

        // 3. Online Activities grouped by GroupActivityBatchId
        var rawOnlineActivities = await _context.StudentActivities
            .AsNoTracking()
            .Include(sa => sa.Student)
            .Include(sa => sa.TemplateActivity)
            .Where(sa => sa.ClassGroupId == id && !sa.IsDeleted)
            .OrderByDescending(sa => sa.ScheduledAt)
            .ToListAsync();

        var onlineBatches = rawOnlineActivities
            .GroupBy(sa => sa.GroupActivityBatchId ?? sa.Id)
            .Select(g =>
            {
                var ordered = g.OrderBy(x => x.Student?.Name).ToList();
                var first = ordered.First();
                var graded = ordered
                    .Where(x => x.Status == "completed" && x.Grade.HasValue)
                    .Select(x => ((double)x.Grade!.Value / (x.MaxGrade > 0 ? (double)x.MaxGrade : 10.0)) * 10.0)
                    .ToList();

                return new ClassGroupOnlineActivityBatchDto
                {
                    BatchId = g.Key,
                    TemplateActivityId = first.TemplateActivityId,
                    Title = first.TemplateActivity?.Title ?? "Atividade Online",
                    Type = first.TemplateActivity?.Type ?? "exercise",
                    ScheduledAt = first.ScheduledAt,
                    MaxGrade = first.MaxGrade,
                    TotalStudents = ordered.Count,
                    CompletedCount = ordered.Count(x => x.Status == "completed"),
                    PendingGradingCount = ordered.Count(x => x.Status == "corrigir"),
                    AverageGrade = graded.Count > 0 ? Math.Round(graded.Average(), 1) : null,
                    Items = ordered.Select(x => new ClassGroupOnlineActivityItemDto
                    {
                        StudentActivityId = x.Id,
                        StudentId = x.StudentId,
                        StudentName = x.Student?.Name ?? "Aluno",
                        StudentPhotoUrl = x.Student?.PhotoUrl,
                        Status = x.Status,
                        Grade = x.Grade,
                        MaxGrade = x.MaxGrade,
                        CompletedAt = x.CompletedAt
                    }).ToList()
                };
            })
            .OrderByDescending(b => b.ScheduledAt)
            .ToList();

        // 4. Manual Assessments (Exams + Exercises) grouped by GroupAssessmentBatchId
        var rawExams = await _context.Exams
            .AsNoTracking()
            .Include(e => e.Student)
            .Where(e => e.ClassGroupId == id && !e.IsDeleted)
            .ToListAsync();

        var rawExercises = await _context.Exercises
            .AsNoTracking()
            .Include(e => e.Student)
            .Where(e => e.ClassGroupId == id && !e.IsDeleted)
            .ToListAsync();

        var examBatches = rawExams
            .GroupBy(e => e.GroupAssessmentBatchId ?? e.Id)
            .Select(g =>
            {
                var ordered = g.OrderBy(x => x.Student?.Name).ToList();
                var first = ordered.First();
                var graded = ordered
                    .Where(x => x.Grade.HasValue)
                    .Select(x => ((double)x.Grade!.Value / (x.MaxGrade > 0 ? (double)x.MaxGrade : 10.0)) * 10.0)
                    .ToList();

                return new ClassGroupManualAssessmentBatchDto
                {
                    BatchId = g.Key,
                    AssessmentType = "exam",
                    Title = first.Title,
                    ScheduledAt = first.ScheduledAt,
                    MaxGrade = first.MaxGrade,
                    Notes = first.Notes,
                    TotalStudents = ordered.Count,
                    GradedCount = graded.Count,
                    AverageGrade = graded.Count > 0 ? Math.Round(graded.Average(), 1) : null,
                    Items = ordered.Select(x => new ClassGroupManualAssessmentItemDto
                    {
                        Id = x.Id,
                        StudentId = x.StudentId,
                        StudentName = x.Student?.Name ?? "Aluno",
                        StudentPhotoUrl = x.Student?.PhotoUrl,
                        Grade = x.Grade,
                        MaxGrade = x.MaxGrade,
                        Notes = x.Notes
                    }).ToList()
                };
            });

        var exerciseBatches = rawExercises
            .GroupBy(e => e.GroupAssessmentBatchId ?? e.Id)
            .Select(g =>
            {
                var ordered = g.OrderBy(x => x.Student?.Name).ToList();
                var first = ordered.First();
                var graded = ordered
                    .Where(x => x.Grade.HasValue)
                    .Select(x => ((double)x.Grade!.Value / (x.MaxGrade > 0 ? (double)x.MaxGrade : 10.0)) * 10.0)
                    .ToList();

                return new ClassGroupManualAssessmentBatchDto
                {
                    BatchId = g.Key,
                    AssessmentType = "exercise",
                    Title = first.Title,
                    ScheduledAt = first.ScheduledAt,
                    MaxGrade = first.MaxGrade,
                    Notes = first.Notes,
                    TotalStudents = ordered.Count,
                    GradedCount = graded.Count,
                    AverageGrade = graded.Count > 0 ? Math.Round(graded.Average(), 1) : null,
                    Items = ordered.Select(x => new ClassGroupManualAssessmentItemDto
                    {
                        Id = x.Id,
                        StudentId = x.StudentId,
                        StudentName = x.Student?.Name ?? "Aluno",
                        StudentPhotoUrl = x.Student?.PhotoUrl,
                        Grade = x.Grade,
                        MaxGrade = x.MaxGrade,
                        Notes = x.Notes
                    }).ToList()
                };
            });

        var manualBatches = examBatches
            .Concat(exerciseBatches)
            .OrderByDescending(b => b.ScheduledAt)
            .ToList();

        // 5. Released Class Sheets (sheets released to ALL active members)
        var activeMemberIds = validMembers.Where(m => m.Student.IsActive).Select(m => m.StudentId).ToList();
        var releasedSheetIds = new List<Guid>();
        if (activeMemberIds.Count > 0)
        {
            var sheetLinks = await _context.ClassSheetStudents
                .AsNoTracking()
                .Where(cs => activeMemberIds.Contains(cs.StudentId))
                .ToListAsync();

            releasedSheetIds = sheetLinks
                .GroupBy(cs => cs.ClassSheetId)
                .Where(g => g.Select(x => x.StudentId).Distinct().Count() >= activeMemberIds.Count)
                .Select(g => g.Key)
                .ToList();
        }

        var groupAttendance = ComputeAttendanceRate(rawLessons);
        double? groupAvgGrade = perGroupGrades.TryGetValue(id, out var gAvgDetail) ? gAvgDetail : null;

        return new ClassGroupDetailDto
        {
            Id = group.Id,
            ProfessorId = group.ProfessorId,
            SubjectId = group.SubjectId,
            LevelId = group.LevelId,
            Name = group.Name,
            Description = group.Description,
            SubjectName = group.Subject?.Name,
            LevelName = group.Level?.Name,
            IsActive = group.IsActive,
            MembersCount = memberDtos.Count,
            AttendanceRate = groupAttendance,
            AverageGrade = groupAvgGrade,
            MembersPreview = memberDtos.Take(5).ToList(),
            CreatedAt = group.CreatedAt,
            Members = memberDtos,
            Lessons = groupedLessons,
            Schedules = groupedSchedules,
            OnlineActivities = onlineBatches,
            ManualAssessments = manualBatches,
            ReleasedSheetIds = releasedSheetIds
        };
    }

    public async Task<ClassGroupResponseDto> CreateAsync(Guid professorId, CreateClassGroupDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            throw new ArgumentException("O nome da turma é obrigatório.");

        // Resolve Subject & Level (fallback to professor's first or auto-create Geral)
        var subject = dto.SubjectId != Guid.Empty
            ? await _context.Subjects.FirstOrDefaultAsync(s => s.Id == dto.SubjectId && s.ProfessorId == professorId)
            : null;
        if (subject == null)
        {
            subject = await _context.Subjects.FirstOrDefaultAsync(s => s.ProfessorId == professorId);
            if (subject == null)
            {
                subject = new Subject { ProfessorId = professorId, Name = "Geral" };
                _context.Subjects.Add(subject);
                await _context.SaveChangesAsync();
            }
        }

        var level = dto.LevelId != Guid.Empty
            ? await _context.Levels.FirstOrDefaultAsync(l => l.Id == dto.LevelId && l.SubjectId == subject.Id)
            : null;
        if (level == null)
        {
            level = await _context.Levels.FirstOrDefaultAsync(l => l.SubjectId == subject.Id);
            if (level == null)
            {
                level = new Level { SubjectId = subject.Id, Name = "Geral" };
                _context.Levels.Add(level);
                await _context.SaveChangesAsync();
            }
        }

        var group = new ClassGroup
        {
            ProfessorId = professorId,
            SubjectId = subject.Id,
            LevelId = level.Id,
            Name = dto.Name.Trim(),
            Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim(),
            IsActive = dto.IsActive
        };

        _context.ClassGroups.Add(group);

        if (dto.StudentIds != null && dto.StudentIds.Count > 0)
        {
            var validStudentIds = await _context.Students
                .Where(s => s.ProfessorId == professorId && dto.StudentIds.Contains(s.Id))
                .Select(s => s.Id)
                .Distinct()
                .ToListAsync();

            foreach (var sid in validStudentIds)
            {
                _context.ClassGroupStudents.Add(new ClassGroupStudent
                {
                    ClassGroupId = group.Id,
                    StudentId = sid,
                    JoinedAt = DateTime.UtcNow
                });
            }
        }

        await _context.SaveChangesAsync();

        var list = await GetByProfessorIdAsync(professorId);
        return list.First(g => g.Id == group.Id);
    }

    public async Task<ClassGroupResponseDto> UpdateAsync(Guid id, Guid professorId, UpdateClassGroupDto dto)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        if (!string.IsNullOrWhiteSpace(dto.Name)) group.Name = dto.Name.Trim();
        if (dto.Description != null) group.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
        if (dto.IsActive.HasValue) group.IsActive = dto.IsActive.Value;

        if (dto.SubjectId.HasValue && dto.SubjectId.Value != Guid.Empty)
        {
            var subject = await _context.Subjects.FirstOrDefaultAsync(s => s.Id == dto.SubjectId.Value && s.ProfessorId == professorId);
            if (subject != null) group.SubjectId = subject.Id;
        }

        if (dto.LevelId.HasValue && dto.LevelId.Value != Guid.Empty)
        {
            var level = await _context.Levels.FirstOrDefaultAsync(l => l.Id == dto.LevelId.Value && l.SubjectId == group.SubjectId);
            if (level != null) group.LevelId = level.Id;
        }

        await _context.SaveChangesAsync();

        var list = await GetByProfessorIdAsync(professorId);
        return list.First(g => g.Id == group.Id);
    }

    public async Task DeleteAsync(Guid id, Guid professorId)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        // Encerrar horários ativos e remover aulas futuras agendadas vinculadas à turma
        var today = DateTime.UtcNow.Date;
        var groupSchedules = await _context.Schedules
            .Where(s => s.ClassGroupId == id && !s.IsDeleted)
            .ToListAsync();
        foreach (var sch in groupSchedules)
        {
            sch.IsDeleted = true;
        }

        var futureLessons = await _context.Lessons
            .Where(l => l.ClassGroupId == id && !l.IsDeleted && l.Status == "scheduled" && l.ScheduledAt.Date >= today)
            .ToListAsync();
        foreach (var l in futureLessons)
        {
            l.IsDeleted = true;
        }

        group.IsDeleted = true;
        await _context.SaveChangesAsync();
    }

    public async Task<ClassGroupDetailDto> AddMembersAsync(Guid id, Guid professorId, AddClassGroupMembersDto dto)
    {
        var group = await _context.ClassGroups
            .Include(g => g.Members)
            .FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var existingIds = group.Members.Select(m => m.StudentId).ToHashSet();
        var toAddIds = await _context.Students
            .Where(s => s.ProfessorId == professorId && dto.StudentIds.Contains(s.Id) && !existingIds.Contains(s.Id))
            .Select(s => s.Id)
            .Distinct()
            .ToListAsync();

        if (toAddIds.Count == 0)
            return await GetDetailAsync(id, professorId);

        foreach (var sid in toAddIds)
        {
            _context.ClassGroupStudents.Add(new ClassGroupStudent
            {
                ClassGroupId = id,
                StudentId = sid,
                JoinedAt = DateTime.UtcNow
            });
        }

        if (dto.SyncActiveSchedules)
        {
            var today = DateTime.UtcNow.Date;
            // Replicar horários ativos da turma para os novos integrantes
            var activeClassSchedules = await _context.Schedules
                .AsNoTracking()
                .Where(s => s.ClassGroupId == id && !s.IsDeleted && (s.ValidUntil == null || s.ValidUntil >= today))
                .ToListAsync();

            var distinctSchedules = activeClassSchedules
                .GroupBy(s => s.GroupScheduleId ?? s.Id)
                .Select(g => g.First())
                .ToList();

            foreach (var sch in distinctSchedules)
            {
                var groupScheduleId = sch.GroupScheduleId ?? sch.Id;
                foreach (var sid in toAddIds)
                {
                    _context.Schedules.Add(new Schedule
                    {
                        ProfessorId = professorId,
                        StudentId = sid,
                        ClassGroupId = id,
                        GroupScheduleId = groupScheduleId,
                        DayOfWeek = sch.DayOfWeek,
                        StartTime = sch.StartTime,
                        EndTime = sch.EndTime,
                        Frequency = sch.Frequency,
                        IsRecurring = sch.IsRecurring,
                        ValidFrom = today > sch.ValidFrom ? today : sch.ValidFrom,
                        ValidUntil = sch.ValidUntil
                    });
                }
            }

            // Replicar aulas futuras já agendadas da turma (reaproveitando o mesmo GroupLessonId!)
            var futureGroupLessons = await _context.Lessons
                .AsNoTracking()
                .Where(l => l.ClassGroupId == id && !l.IsDeleted && l.Status == "scheduled" && l.ScheduledAt.Date >= today)
                .ToListAsync();

            var distinctFutureLessons = futureGroupLessons
                .GroupBy(l => l.GroupLessonId ?? l.Id)
                .Select(g => g.First())
                .ToList();

            foreach (var fl in distinctFutureLessons)
            {
                var glId = fl.GroupLessonId ?? fl.Id;
                foreach (var sid in toAddIds)
                {
                    var alreadyExists = await _context.Lessons.AnyAsync(l =>
                        l.StudentId == sid && !l.IsDeleted && l.ScheduledAt == fl.ScheduledAt);
                    if (!alreadyExists)
                    {
                        _context.Lessons.Add(new Lesson
                        {
                            ProfessorId = professorId,
                            StudentId = sid,
                            ClassGroupId = id,
                            GroupLessonId = glId,
                            Title = fl.Title,
                            ScheduledAt = fl.ScheduledAt,
                            DurationMinutes = fl.DurationMinutes,
                            Status = "scheduled",
                            Notes = fl.Notes
                        });
                    }
                }
            }
        }

        await _context.SaveChangesAsync();
        return await GetDetailAsync(id, professorId);
    }

    public async Task RemoveMemberAsync(Guid id, Guid studentId, Guid professorId)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var member = await _context.ClassGroupStudents
            .FirstOrDefaultAsync(m => m.ClassGroupId == id && m.StudentId == studentId);
        if (member != null)
        {
            _context.ClassGroupStudents.Remove(member);
        }

        // Encerrar horários vinculados à turma e limpar aulas futuras agendadas desse aluno (mantendo histórico passado)
        var today = DateTime.UtcNow.Date;
        var memberSchedules = await _context.Schedules
            .Where(s => s.ClassGroupId == id && s.StudentId == studentId && !s.IsDeleted)
            .ToListAsync();
        foreach (var sch in memberSchedules)
        {
            if (!sch.ValidUntil.HasValue || sch.ValidUntil.Value.Date > today)
                sch.ValidUntil = today;
        }

        var futureLessons = await _context.Lessons
            .Where(l => l.ClassGroupId == id && l.StudentId == studentId && !l.IsDeleted && l.Status == "scheduled" && l.ScheduledAt.Date > today)
            .ToListAsync();
        foreach (var l in futureLessons)
        {
            l.IsDeleted = true;
        }

        await _context.SaveChangesAsync();
    }

    public async Task<ClassGroupLessonDto> CreateLessonAsync(Guid id, Guid professorId, CreateClassGroupLessonDto dto)
    {
        var group = await _context.ClassGroups
            .Include(g => g.Members).ThenInclude(m => m.Student)
            .FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var activeMembers = group.Members
            .Where(m => m.Student != null && !m.Student.IsDeleted && m.Student.IsActive)
            .OrderBy(m => m.Student.Name)
            .ToList();

        if (activeMembers.Count == 0)
            throw new InvalidOperationException("Adicione pelo menos um aluno ativo à turma antes de criar uma aula.");

        var groupLessonId = Guid.NewGuid();
        var attendanceMap = (dto.Attendances ?? new List<StudentAttendanceEntryDto>())
            .ToDictionary(a => a.StudentId, a => a.Status);

        var createdLessons = new List<Lesson>();
        foreach (var member in activeMembers)
        {
            var status = attendanceMap.TryGetValue(member.StudentId, out var customStatus)
                ? customStatus
                : (string.IsNullOrWhiteSpace(dto.Status) ? "scheduled" : dto.Status);

            var lesson = new Lesson
            {
                ProfessorId = professorId,
                StudentId = member.StudentId,
                ClassGroupId = id,
                GroupLessonId = groupLessonId,
                Title = string.IsNullOrWhiteSpace(dto.Title) ? $"Aula - {group.Name}" : dto.Title.Trim(),
                ScheduledAt = dto.ScheduledAt,
                DurationMinutes = dto.DurationMinutes > 0 ? dto.DurationMinutes : 60,
                Status = status,
                Notes = dto.Notes
            };
            _context.Lessons.Add(lesson);
            createdLessons.Add(lesson);
        }

        await _context.SaveChangesAsync();

        var detail = await GetDetailAsync(id, professorId);
        return detail.Lessons.First(l => l.GroupLessonId == groupLessonId);
    }

    public async Task<ClassGroupLessonDto> UpdateLessonAsync(Guid id, Guid groupLessonId, Guid professorId, UpdateClassGroupLessonDto dto)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var lessons = await _context.Lessons
            .Where(l => l.ClassGroupId == id && (l.GroupLessonId == groupLessonId || l.Id == groupLessonId) && !l.IsDeleted)
            .ToListAsync();

        if (lessons.Count == 0)
            throw new KeyNotFoundException("Aula da turma não encontrada.");

        var attendanceMap = (dto.Attendances ?? new List<StudentAttendanceEntryDto>())
            .ToDictionary(a => a.StudentId, a => a.Status);

        foreach (var lesson in lessons)
        {
            if (dto.Title != null) lesson.Title = dto.Title;
            if (dto.ScheduledAt.HasValue) lesson.ScheduledAt = dto.ScheduledAt.Value;
            if (dto.DurationMinutes.HasValue && dto.DurationMinutes.Value > 0) lesson.DurationMinutes = dto.DurationMinutes.Value;
            if (dto.Notes != null) lesson.Notes = dto.Notes;

            if (attendanceMap.TryGetValue(lesson.StudentId, out var perStudentStatus))
            {
                lesson.Status = perStudentStatus;
            }
            else if (!string.IsNullOrWhiteSpace(dto.Status))
            {
                lesson.Status = dto.Status;
            }
        }

        await _context.SaveChangesAsync();

        var detail = await GetDetailAsync(id, professorId);
        return detail.Lessons.First(l => l.GroupLessonId == groupLessonId);
    }

    public async Task DeleteLessonAsync(Guid id, Guid groupLessonId, Guid professorId)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var lessons = await _context.Lessons
            .Where(l => l.ClassGroupId == id && (l.GroupLessonId == groupLessonId || l.Id == groupLessonId) && !l.IsDeleted)
            .ToListAsync();

        foreach (var l in lessons)
        {
            l.IsDeleted = true;
        }

        await _context.SaveChangesAsync();
    }

    public async Task<ClassGroupScheduleDto> CreateScheduleAsync(Guid id, Guid professorId, CreateClassGroupScheduleDto dto)
    {
        var group = await _context.ClassGroups
            .Include(g => g.Members).ThenInclude(m => m.Student)
            .FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var activeMembers = group.Members
            .Where(m => m.Student != null && !m.Student.IsDeleted && m.Student.IsActive)
            .ToList();

        if (activeMembers.Count == 0)
            throw new InvalidOperationException("Adicione pelo menos um aluno ativo à turma antes de criar um horário.");

        var startTime = TimeSpan.Parse(dto.StartTime);
        var endTime = TimeSpan.Parse(dto.EndTime);
        var duration = (int)(endTime - startTime).TotalMinutes;
        if (duration <= 0) duration = 60;
        var freq = NormalizeFrequency(dto.Frequency);

        var groupScheduleId = Guid.NewGuid();
        foreach (var member in activeMembers)
        {
            _context.Schedules.Add(new Schedule
            {
                ProfessorId = professorId,
                StudentId = member.StudentId,
                ClassGroupId = id,
                GroupScheduleId = groupScheduleId,
                DayOfWeek = dto.DayOfWeek,
                StartTime = startTime,
                EndTime = endTime,
                Frequency = freq,
                IsRecurring = dto.IsRecurring,
                ValidFrom = dto.ValidFrom,
                ValidUntil = dto.ValidUntil
            });
        }

        // Gerar aulas automaticamente compartilhando o mesmo GroupLessonId por data!
        var holidayDates = await GetProfessorHolidayDatesAsync(professorId);
        var baseDate = dto.ValidFrom.Date;
        var endOfYear = dto.ValidUntil.HasValue ? dto.ValidUntil.Value.Date : new DateTime(baseDate.Year, 12, 31);
        if ((endOfYear - baseDate).TotalDays < 90)
            endOfYear = new DateTime(baseDate.Year + 1, 12, 31);
        if ((endOfYear - baseDate).TotalDays > 730)
            endOfYear = baseDate.AddDays(730);

        var activeStudentIds = activeMembers.Select(m => m.StudentId).ToList();
        var existingLessons = await _context.Lessons
            .AsNoTracking()
            .Where(l => activeStudentIds.Contains(l.StudentId) && !l.IsDeleted && l.ScheduledAt >= baseDate && l.ScheduledAt <= endOfYear.AddDays(1))
            .Select(l => new { l.StudentId, l.ScheduledAt })
            .ToListAsync();
        var existingKeys = existingLessons
            .Select(x => $"{x.StudentId:N}_{x.ScheduledAt:yyyyMMddHHmm}")
            .ToHashSet();

        for (var date = baseDate; date <= endOfYear; date = date.AddDays(1))
        {
            if (!MatchesScheduleFrequency(date, dto.DayOfWeek, dto.ValidFrom, dto.ValidUntil, freq))
                continue;

            var scheduledAt = date.Add(startTime);
            var isHoliday = holidayDates.Contains(date.Date);
            var groupLessonId = Guid.NewGuid();

            foreach (var member in activeMembers)
            {
                var key = $"{member.StudentId:N}_{scheduledAt:yyyyMMddHHmm}";
                if (existingKeys.Contains(key)) continue;

                _context.Lessons.Add(new Lesson
                {
                    ProfessorId = professorId,
                    StudentId = member.StudentId,
                    ClassGroupId = id,
                    GroupLessonId = groupLessonId,
                    Title = $"Aula - {group.Name}",
                    ScheduledAt = scheduledAt,
                    DurationMinutes = duration,
                    Status = isHoliday ? "holiday" : "scheduled"
                });
                existingKeys.Add(key);
            }

            if (!dto.IsRecurring)
                break;
        }

        await _context.SaveChangesAsync();

        return new ClassGroupScheduleDto
        {
            GroupScheduleId = groupScheduleId,
            ClassGroupId = id,
            DayOfWeek = dto.DayOfWeek,
            StartTime = startTime.ToString(@"hh\:mm"),
            EndTime = endTime.ToString(@"hh\:mm"),
            Frequency = freq,
            IsRecurring = dto.IsRecurring,
            ValidFrom = dto.ValidFrom,
            ValidUntil = dto.ValidUntil,
            StudentCount = activeMembers.Count
        };
    }

    public async Task<ClassGroupScheduleDto> UpdateScheduleAsync(Guid id, Guid groupScheduleId, Guid professorId, UpdateClassGroupScheduleDto dto)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var schedules = await _context.Schedules
            .Where(s => s.ClassGroupId == id && (s.GroupScheduleId == groupScheduleId || s.Id == groupScheduleId) && !s.IsDeleted)
            .ToListAsync();

        if (schedules.Count == 0)
            throw new KeyNotFoundException("Horário da turma não encontrado.");

        var oldDayOfWeek = schedules[0].DayOfWeek;
        var oldStartTime = schedules[0].StartTime;

        foreach (var sch in schedules)
        {
            if (dto.DayOfWeek.HasValue) sch.DayOfWeek = dto.DayOfWeek.Value;
            if (!string.IsNullOrWhiteSpace(dto.StartTime)) sch.StartTime = TimeSpan.Parse(dto.StartTime);
            if (!string.IsNullOrWhiteSpace(dto.EndTime)) sch.EndTime = TimeSpan.Parse(dto.EndTime);
            if (!string.IsNullOrWhiteSpace(dto.Frequency)) sch.Frequency = NormalizeFrequency(dto.Frequency);
            if (dto.IsRecurring.HasValue) sch.IsRecurring = dto.IsRecurring.Value;
            if (dto.ValidFrom.HasValue) sch.ValidFrom = dto.ValidFrom.Value;
            if (dto.ValidUntil.HasValue) sch.ValidUntil = dto.ValidUntil.Value;
        }

        // Atualizar aulas futuras agendadas que correspondiam ao dia/horário anterior
        var newStartTime = schedules[0].StartTime;
        var newEndTime = schedules[0].EndTime;
        var newDayOfWeek = schedules[0].DayOfWeek;
        var newDuration = (int)(newEndTime - newStartTime).TotalMinutes;
        if (newDuration <= 0) newDuration = 60;

        var today = DateTime.UtcNow.Date;
        var futureLessons = await _context.Lessons
            .Where(l => l.ClassGroupId == id && !l.IsDeleted && l.Status == "scheduled" && l.ScheduledAt.Date >= today)
            .ToListAsync();

        foreach (var l in futureLessons)
        {
            if ((int)l.ScheduledAt.DayOfWeek == oldDayOfWeek && l.ScheduledAt.TimeOfDay == oldStartTime)
            {
                var dayDiff = newDayOfWeek - oldDayOfWeek;
                l.ScheduledAt = l.ScheduledAt.Date.AddDays(dayDiff).Add(newStartTime);
                l.DurationMinutes = newDuration;
            }
        }

        await _context.SaveChangesAsync();

        var first = schedules[0];
        return new ClassGroupScheduleDto
        {
            GroupScheduleId = groupScheduleId,
            ClassGroupId = id,
            DayOfWeek = first.DayOfWeek,
            StartTime = first.StartTime.ToString(@"hh\:mm"),
            EndTime = first.EndTime.ToString(@"hh\:mm"),
            Frequency = first.Frequency,
            IsRecurring = first.IsRecurring,
            ValidFrom = first.ValidFrom,
            ValidUntil = first.ValidUntil,
            StudentCount = schedules.Count
        };
    }

    public async Task EndScheduleAsync(Guid id, Guid groupScheduleId, Guid professorId, DateTime endDate)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var schedules = await _context.Schedules
            .Where(s => s.ClassGroupId == id && (s.GroupScheduleId == groupScheduleId || s.Id == groupScheduleId) && !s.IsDeleted)
            .ToListAsync();

        if (schedules.Count == 0)
            throw new KeyNotFoundException("Horário da turma não encontrado.");

        var dayOfWeek = schedules[0].DayOfWeek;
        var startTime = schedules[0].StartTime;

        foreach (var sch in schedules)
        {
            sch.ValidUntil = endDate.Date;
        }

        var futureLessons = await _context.Lessons
            .Where(l => l.ClassGroupId == id && !l.IsDeleted && l.Status == "scheduled" && l.ScheduledAt.Date > endDate.Date)
            .ToListAsync();

        foreach (var l in futureLessons)
        {
            if ((int)l.ScheduledAt.DayOfWeek == dayOfWeek && l.ScheduledAt.TimeOfDay == startTime)
                l.IsDeleted = true;
        }

        await _context.SaveChangesAsync();
    }

    public async Task DeleteScheduleAsync(Guid id, Guid groupScheduleId, Guid professorId)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var schedules = await _context.Schedules
            .Where(s => s.ClassGroupId == id && (s.GroupScheduleId == groupScheduleId || s.Id == groupScheduleId) && !s.IsDeleted)
            .ToListAsync();

        if (schedules.Count == 0) return;

        var dayOfWeek = schedules[0].DayOfWeek;
        var startTime = schedules[0].StartTime;
        var today = DateTime.UtcNow.Date;

        foreach (var sch in schedules)
            sch.IsDeleted = true;

        var futureLessons = await _context.Lessons
            .Where(l => l.ClassGroupId == id && !l.IsDeleted && l.Status == "scheduled" && l.ScheduledAt.Date >= today)
            .ToListAsync();

        foreach (var l in futureLessons)
        {
            if ((int)l.ScheduledAt.DayOfWeek == dayOfWeek && l.ScheduledAt.TimeOfDay == startTime)
                l.IsDeleted = true;
        }

        await _context.SaveChangesAsync();
    }

    public async Task<ClassGroupOnlineActivityBatchDto> AssignOnlineActivityAsync(Guid id, Guid professorId, AssignClassGroupActivityDto dto)
    {
        var group = await _context.ClassGroups
            .Include(g => g.Members).ThenInclude(m => m.Student)
            .FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var template = await _context.TemplateActivities
            .Include(t => t.Questions)
            .FirstOrDefaultAsync(t => t.Id == dto.TemplateActivityId && t.ProfessorId == professorId)
            ?? throw new KeyNotFoundException("Modelo de atividade não encontrado.");

        var activeMembers = group.Members
            .Where(m => m.Student != null && !m.Student.IsDeleted && m.Student.IsActive)
            .OrderBy(m => m.Student.Name)
            .ToList();

        if (activeMembers.Count == 0)
            throw new InvalidOperationException("Adicione pelo menos um aluno ativo à turma antes de atribuir uma atividade.");

        var batchId = Guid.NewGuid();
        var scheduledAt = dto.ScheduledAt ?? DateTime.UtcNow;
        var baseTime = DateTime.UtcNow;
        var orderedQuestions = template.Questions.Where(q => !q.IsDeleted).OrderBy(q => q.CreatedAt).ToList();

        foreach (var member in activeMembers)
        {
            var studentActivity = new StudentActivity
            {
                StudentId = member.StudentId,
                TemplateActivityId = template.Id,
                ClassGroupId = id,
                GroupActivityBatchId = batchId,
                ScheduledAt = scheduledAt,
                MaxGrade = template.MaxGrade,
                Status = "pending"
            };

            var index = 0;
            foreach (var q in orderedQuestions)
            {
                studentActivity.Answers.Add(new StudentAnswer
                {
                    CreatedAt = baseTime.AddMilliseconds(index++ * 10),
                    QuestionText = q.QuestionText,
                    QuestionType = q.QuestionType,
                    OptionA = q.OptionA,
                    OptionB = q.OptionB,
                    OptionC = q.OptionC,
                    OptionD = q.OptionD,
                    CorrectOption = q.CorrectOption,
                    Weight = q.Weight,
                    AudioUrl = q.AudioUrl,
                    AudioAnswerMode = q.AudioAnswerMode ?? "none",
                    SelectedOption = null
                });
            }

            _context.StudentActivities.Add(studentActivity);
        }

        await _context.SaveChangesAsync();

        var detail = await GetDetailAsync(id, professorId);
        return detail.OnlineActivities.First(b => b.BatchId == batchId);
    }

    public async Task DeleteOnlineActivityBatchAsync(Guid id, Guid batchId, Guid professorId)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var items = await _context.StudentActivities
            .Where(sa => sa.ClassGroupId == id && (sa.GroupActivityBatchId == batchId || sa.Id == batchId) && !sa.IsDeleted)
            .ToListAsync();

        foreach (var item in items)
            item.IsDeleted = true;

        await _context.SaveChangesAsync();
    }

    public async Task<ClassGroupManualAssessmentBatchDto> CreateManualAssessmentAsync(Guid id, Guid professorId, CreateClassGroupManualAssessmentDto dto)
    {
        var group = await _context.ClassGroups
            .Include(g => g.Members).ThenInclude(m => m.Student)
            .FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var activeMembers = group.Members
            .Where(m => m.Student != null && !m.Student.IsDeleted && m.Student.IsActive)
            .OrderBy(m => m.Student.Name)
            .ToList();

        if (activeMembers.Count == 0)
            throw new InvalidOperationException("Adicione pelo menos um aluno ativo à turma antes de lançar uma prova ou exercício.");

        var batchId = Guid.NewGuid();
        var gradeMap = (dto.StudentGrades ?? new List<StudentManualGradeInputDto>())
            .ToDictionary(g => g.StudentId, g => g);

        var isExam = string.Equals(dto.AssessmentType, "exam", StringComparison.OrdinalIgnoreCase);

        foreach (var member in activeMembers)
        {
            gradeMap.TryGetValue(member.StudentId, out var custom);
            if (isExam)
            {
                _context.Exams.Add(new Exam
                {
                    StudentId = member.StudentId,
                    ClassGroupId = id,
                    GroupAssessmentBatchId = batchId,
                    Title = dto.Title.Trim(),
                    ScheduledAt = dto.ScheduledAt,
                    MaxGrade = dto.MaxGrade > 0 ? dto.MaxGrade : 10,
                    Grade = custom?.Grade,
                    Notes = custom?.Notes ?? dto.Notes
                });
            }
            else
            {
                _context.Exercises.Add(new Exercise
                {
                    StudentId = member.StudentId,
                    ClassGroupId = id,
                    GroupAssessmentBatchId = batchId,
                    Title = dto.Title.Trim(),
                    ScheduledAt = dto.ScheduledAt,
                    MaxGrade = dto.MaxGrade > 0 ? dto.MaxGrade : 10,
                    Grade = custom?.Grade,
                    Notes = custom?.Notes ?? dto.Notes
                });
            }
        }

        await _context.SaveChangesAsync();

        var detail = await GetDetailAsync(id, professorId);
        return detail.ManualAssessments.First(b => b.BatchId == batchId);
    }

    public async Task<ClassGroupManualAssessmentBatchDto> UpdateManualAssessmentAsync(Guid id, Guid batchId, Guid professorId, UpdateClassGroupManualAssessmentGradesDto dto)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var gradeMap = dto.StudentGrades.ToDictionary(g => g.StudentId, g => g);
        var isExam = string.Equals(dto.AssessmentType, "exam", StringComparison.OrdinalIgnoreCase);

        if (isExam)
        {
            var items = await _context.Exams
                .Where(e => e.ClassGroupId == id && (e.GroupAssessmentBatchId == batchId || e.Id == batchId) && !e.IsDeleted)
                .ToListAsync();
            foreach (var item in items)
            {
                if (!string.IsNullOrWhiteSpace(dto.Title)) item.Title = dto.Title.Trim();
                if (dto.ScheduledAt.HasValue) item.ScheduledAt = dto.ScheduledAt.Value;
                if (dto.MaxGrade.HasValue && dto.MaxGrade.Value > 0) item.MaxGrade = dto.MaxGrade.Value;
                if (gradeMap.TryGetValue(item.StudentId, out var g))
                {
                    item.Grade = g.Grade;
                    if (g.Notes != null) item.Notes = g.Notes;
                }
                else if (dto.Notes != null)
                {
                    item.Notes = dto.Notes;
                }
            }
        }
        else
        {
            var items = await _context.Exercises
                .Where(e => e.ClassGroupId == id && (e.GroupAssessmentBatchId == batchId || e.Id == batchId) && !e.IsDeleted)
                .ToListAsync();
            foreach (var item in items)
            {
                if (!string.IsNullOrWhiteSpace(dto.Title)) item.Title = dto.Title.Trim();
                if (dto.ScheduledAt.HasValue) item.ScheduledAt = dto.ScheduledAt.Value;
                if (dto.MaxGrade.HasValue && dto.MaxGrade.Value > 0) item.MaxGrade = dto.MaxGrade.Value;
                if (gradeMap.TryGetValue(item.StudentId, out var g))
                {
                    item.Grade = g.Grade;
                    if (g.Notes != null) item.Notes = g.Notes;
                }
                else if (dto.Notes != null)
                {
                    item.Notes = dto.Notes;
                }
            }
        }

        await _context.SaveChangesAsync();

        var detail = await GetDetailAsync(id, professorId);
        return detail.ManualAssessments.First(b => b.BatchId == batchId);
    }

    public async Task DeleteManualAssessmentBatchAsync(Guid id, Guid batchId, string assessmentType, Guid professorId)
    {
        var group = await _context.ClassGroups.FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var isExam = string.Equals(assessmentType, "exam", StringComparison.OrdinalIgnoreCase);
        if (isExam)
        {
            var items = await _context.Exams
                .Where(e => e.ClassGroupId == id && (e.GroupAssessmentBatchId == batchId || e.Id == batchId) && !e.IsDeleted)
                .ToListAsync();
            foreach (var item in items) item.IsDeleted = true;
        }
        else
        {
            var items = await _context.Exercises
                .Where(e => e.ClassGroupId == id && (e.GroupAssessmentBatchId == batchId || e.Id == batchId) && !e.IsDeleted)
                .ToListAsync();
            foreach (var item in items) item.IsDeleted = true;
        }

        await _context.SaveChangesAsync();
    }

    public async Task<bool> ToggleSheetReleaseAsync(Guid id, Guid sheetId, Guid professorId)
    {
        var group = await _context.ClassGroups
            .Include(g => g.Members).ThenInclude(m => m.Student)
            .FirstOrDefaultAsync(g => g.Id == id)
            ?? throw new KeyNotFoundException("Turma não encontrada.");
        if (group.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var sheetExists = await _context.ClassSheets
            .AnyAsync(cs => cs.Id == sheetId && cs.Level.Subject.ProfessorId == professorId && !cs.IsDeleted);
        if (!sheetExists)
            throw new KeyNotFoundException("Ficha pedagógica não encontrada.");

        var activeMemberIds = group.Members
            .Where(m => m.Student != null && !m.Student.IsDeleted && m.Student.IsActive)
            .Select(m => m.StudentId)
            .ToList();

        if (activeMemberIds.Count == 0)
            throw new InvalidOperationException("Adicione pelo menos um aluno ativo à turma.");

        var existingLinks = await _context.ClassSheetStudents
            .Where(cs => cs.ClassSheetId == sheetId && activeMemberIds.Contains(cs.StudentId))
            .ToListAsync();

        var existingSet = existingLinks.Select(x => x.StudentId).ToHashSet();
        var allReleased = activeMemberIds.All(sid => existingSet.Contains(sid));

        if (allReleased)
        {
            _context.ClassSheetStudents.RemoveRange(existingLinks);
            await _context.SaveChangesAsync();
            return false;
        }
        else
        {
            foreach (var sid in activeMemberIds)
            {
                if (!existingSet.Contains(sid))
                {
                    _context.ClassSheetStudents.Add(new ClassSheetStudent
                    {
                        ClassSheetId = sheetId,
                        StudentId = sid
                    });
                }
            }
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
