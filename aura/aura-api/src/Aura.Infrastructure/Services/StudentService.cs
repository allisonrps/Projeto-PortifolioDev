using AutoMapper;
using Microsoft.EntityFrameworkCore;
using Aura.Application.DTOs.Students;
using Aura.Application.Services;
using Aura.Domain.Entities;
using Aura.Domain.Interfaces;
using Aura.Infrastructure.Data;
using SkiaSharp;

namespace Aura.Infrastructure.Services;

public class StudentService : IStudentService
{
    private readonly IStudentRepository _studentRepo;
    private readonly ISubjectRepository _subjectRepo;
    private readonly ILevelRepository _levelRepo;
    private readonly ILessonRepository _lessonRepo;
    private readonly IScheduleRepository _scheduleRepo;
    private readonly IMapper _mapper;
    private readonly IFileStorageService _fileStorage;
    private readonly AuraDbContext _context;

    public StudentService(
        IStudentRepository studentRepo,
        ISubjectRepository subjectRepo,
        ILevelRepository levelRepo,
        ILessonRepository lessonRepo,
        IScheduleRepository scheduleRepo,
        IMapper mapper,
        IFileStorageService fileStorage,
        AuraDbContext context)
    {
        _studentRepo = studentRepo;
        _subjectRepo = subjectRepo;
        _levelRepo = levelRepo;
        _lessonRepo = lessonRepo;
        _scheduleRepo = scheduleRepo;
        _mapper = mapper;
        _fileStorage = fileStorage;
        _context = context;
    }

    private async Task PurgeFutureLessonsAfterLastClassAsync(Student student)
    {
        if (student.IsActive && !student.LastClassDate.HasValue)
            return;

        var cutoffDate = (student.LastClassDate ?? DateTime.UtcNow).Date;
        var cutoffEndOfDay = cutoffDate.AddDays(1).AddTicks(-1);

        var futureLessons = await _lessonRepo.Query()
            .Where(l => l.StudentId == student.Id && !l.IsDeleted && l.ScheduledAt > cutoffEndOfDay)
            .ToListAsync();

        foreach (var lesson in futureLessons)
        {
            await _lessonRepo.DeleteAsync(lesson);
        }

        if (!student.IsActive)
        {
            var schedules = await _scheduleRepo.GetByStudentIdAsync(student.Id);
            foreach (var schedule in schedules)
            {
                if (!schedule.ValidUntil.HasValue || schedule.ValidUntil.Value.Date > cutoffDate)
                {
                    schedule.ValidUntil = cutoffDate;
                    await _scheduleRepo.UpdateAsync(schedule);
                }
            }
        }
    }

    private static DateTime GetEffectiveAssessmentDate(DateTime scheduledAt, DateTime? completedAt, DateTime createdAt, bool isOnline)
    {
        if (isOnline)
            return completedAt ?? createdAt;

        if (scheduledAt.TimeOfDay == TimeSpan.Zero && scheduledAt.Date == createdAt.Date)
            return createdAt;

        return scheduledAt.TimeOfDay == TimeSpan.Zero ? scheduledAt.Date.AddHours(12) : scheduledAt;
    }

    public async Task<IEnumerable<StudentResponseDto>> GetByProfessorIdAsync(Guid professorId)
    {
        var students = await _studentRepo.GetByProfessorIdAsync(professorId);
        var dtos = _mapper.Map<List<StudentResponseDto>>(students);

        if (dtos.Count > 0)
        {
            var studentIds = dtos.Select(d => d.Id).ToList();

            // Carrega histórico de níveis para zerar a média quando o aluno muda de nível
            var allHistories = await _context.StudentLevelHistories
                .AsNoTracking()
                .Where(h => studentIds.Contains(h.StudentId) && !h.IsDeleted)
                .ToListAsync();

            var cutoffByStudent = new Dictionary<Guid, DateTime?>();
            foreach (var g in allHistories.GroupBy(h => h.StudentId))
            {
                var ordered = g.OrderByDescending(h => h.EndedAt == null).ThenByDescending(h => h.StartedAt).ToList();
                var current = ordered.FirstOrDefault();
                // Só aplica corte de data se o aluno já tiver passado por outro nível antes (mais de 1 período)
                cutoffByStudent[g.Key] = ordered.Count > 1 && current != null ? current.StartedAt : null;
            }

            var currentStartedMap = allHistories
                .GroupBy(h => h.StudentId)
                .ToDictionary(
                    g => g.Key,
                    g => g.OrderByDescending(h => h.EndedAt == null).ThenByDescending(h => h.StartedAt).First().StartedAt
                );

            var onlineGrades = await _context.StudentActivities
                .AsNoTracking()
                .Where(a => studentIds.Contains(a.StudentId) && a.Status == "completed" && a.Grade != null)
                .Select(a => new { a.StudentId, Grade = a.Grade!.Value, a.MaxGrade, a.ScheduledAt, a.CompletedAt, a.CreatedAt, IsOnline = true })
                .ToListAsync();

            var examGrades = await _context.Exams
                .AsNoTracking()
                .Where(e => studentIds.Contains(e.StudentId) && e.Grade != null)
                .Select(e => new { e.StudentId, Grade = e.Grade!.Value, e.MaxGrade, e.ScheduledAt, CompletedAt = (DateTime?)null, e.CreatedAt, IsOnline = false })
                .ToListAsync();

            var exerciseGrades = await _context.Exercises
                .AsNoTracking()
                .Where(e => studentIds.Contains(e.StudentId) && e.Grade != null)
                .Select(e => new { e.StudentId, Grade = e.Grade!.Value, e.MaxGrade, e.ScheduledAt, CompletedAt = (DateTime?)null, e.CreatedAt, IsOnline = false })
                .ToListAsync();

            var gradesByStudent = onlineGrades
                .Concat(examGrades)
                .Concat(exerciseGrades)
                .Where(x =>
                {
                    if (!cutoffByStudent.TryGetValue(x.StudentId, out var cutoff) || !cutoff.HasValue)
                        return true;
                    var eff = GetEffectiveAssessmentDate(x.ScheduledAt, x.CompletedAt, x.CreatedAt, x.IsOnline);
                    return eff >= cutoff.Value;
                })
                .GroupBy(x => x.StudentId)
                .ToDictionary(
                    g => g.Key,
                    g => Math.Round(
                        g.Average(x =>
                        {
                            var max = x.MaxGrade > 0 ? (double)x.MaxGrade : 10.0;
                            return ((double)x.Grade / max) * 10.0;
                        }),
                        1
                    )
                );

            foreach (var dto in dtos)
            {
                if (gradesByStudent.TryGetValue(dto.Id, out var avg))
                    dto.AverageGrade = avg;
                if (currentStartedMap.TryGetValue(dto.Id, out var startedAt))
                    dto.CurrentLevelStartedAt = startedAt;
            }
        }

        return dtos;
    }

    public async Task<StudentDetailDto> GetDetailAsync(Guid id, Guid professorId)
    {
        var student = await _studentRepo.GetDetailByIdAsync(id)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");
        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        if (!student.IsActive || student.LastClassDate.HasValue)
        {
            var cutoffEndOfDay = (student.LastClassDate ?? DateTime.UtcNow).Date.AddDays(1).AddTicks(-1);
            if (student.Lessons.Any(l => l.ScheduledAt > cutoffEndOfDay))
            {
                await PurgeFutureLessonsAfterLastClassAsync(student);
                student = await _studentRepo.GetDetailByIdAsync(id) ?? student;
            }
        }

        var dto = _mapper.Map<StudentDetailDto>(student);
        var history = await BuildLevelHistoryAsync(student.Id);
        var current = history.FirstOrDefault(h => h.IsCurrent) ?? history.FirstOrDefault();
        if (current != null)
        {
            dto.CurrentLevelStartedAt = current.StartedAt;
            dto.AverageGrade = current.AverageGrade;
        }
        return dto;
    }

    public async Task<StudentResponseDto> CreateAsync(Guid professorId, CreateStudentDto dto)
    {
        var subject = dto.SubjectId != Guid.Empty ? await _subjectRepo.GetByIdAsync(dto.SubjectId) : null;
        if (subject != null && subject.ProfessorId != professorId)
            subject = null;

        if (subject == null)
        {
            var professorSubjects = await _subjectRepo.GetByProfessorIdAsync(professorId);
            subject = professorSubjects.FirstOrDefault();
            if (subject == null)
            {
                subject = new Subject { Name = "Geral", ProfessorId = professorId };
                await _subjectRepo.AddAsync(subject);
            }
            dto.SubjectId = subject.Id;
        }

        var level = dto.LevelId != Guid.Empty ? await _levelRepo.GetByIdAsync(dto.LevelId) : null;
        if (level != null && level.SubjectId != dto.SubjectId)
            level = null;

        if (level == null)
        {
            var subjectLevels = await _levelRepo.GetBySubjectIdAsync(dto.SubjectId);
            level = subjectLevels.FirstOrDefault();
            if (level == null)
            {
                level = new Level { SubjectId = dto.SubjectId, Name = "Geral" };
                await _levelRepo.AddAsync(level);
            }
            dto.LevelId = level.Id;
        }

        var student = _mapper.Map<Student>(dto);
        student.ProfessorId = professorId;
        student.FirstClassDate = dto.FirstClassDate;
        student.PaymentDueDay = dto.PaymentDueDay is >= 1 and <= 31 ? dto.PaymentDueDay : null;
        await _studentRepo.AddAsync(student);

        // Registra o primeiro nível do aluno no histórico automaticamente
        _context.StudentLevelHistories.Add(new StudentLevelHistory
        {
            StudentId = student.Id,
            SubjectId = subject.Id,
            SubjectName = subject.Name,
            LevelId = level.Id,
            LevelName = level.Name,
            StartedAt = student.FirstClassDate ?? DateTime.UtcNow,
            EndedAt = null
        });
        await _context.SaveChangesAsync();

        var loaded = await _studentRepo.GetDetailByIdAsync(student.Id);
        return _mapper.Map<StudentResponseDto>(loaded ?? student);
    }

    public async Task<StudentResponseDto> UpdateAsync(Guid id, Guid professorId, UpdateStudentDto dto)
    {
        var student = await _studentRepo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");
        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var previousSubjectId = student.SubjectId;
        var previousLevelId = student.LevelId;

        if (dto.SubjectId.HasValue && dto.SubjectId.Value != Guid.Empty && dto.SubjectId.Value != student.SubjectId)
        {
            var subject = await _subjectRepo.GetByIdAsync(dto.SubjectId.Value);
            if (subject != null)
            {
                if (subject.ProfessorId != professorId)
                    throw new UnauthorizedAccessException("Acesso negado à matéria.");
                student.SubjectId = subject.Id;
            }
        }

        if (dto.LevelId.HasValue && dto.LevelId.Value != Guid.Empty && dto.LevelId.Value != student.LevelId)
        {
            var level = await _levelRepo.GetByIdAsync(dto.LevelId.Value);
            if (level != null && level.SubjectId == student.SubjectId)
            {
                student.LevelId = level.Id;
            }
            else if (level == null || level.SubjectId != student.SubjectId)
            {
                var subjectLevels = await _levelRepo.GetBySubjectIdAsync(student.SubjectId);
                var fallbackLevel = subjectLevels.FirstOrDefault();
                if (fallbackLevel != null)
                {
                    student.LevelId = fallbackLevel.Id;
                }
            }
        }

        var levelOrSubjectChanged = student.LevelId != previousLevelId || student.SubjectId != previousSubjectId;

        if (dto.Name != null) student.Name = dto.Name;
        if (dto.BirthDate.HasValue) student.BirthDate = dto.BirthDate;
        if (dto.Phone != null) student.Phone = dto.Phone;
        if (dto.GuardianName != null) student.GuardianName = dto.GuardianName;
        if (dto.GuardianPhone != null) student.GuardianPhone = dto.GuardianPhone;
        if (dto.City != null) student.City = dto.City;
        if (dto.State != null) student.State = dto.State;
        if (dto.Country != null) student.Country = dto.Country;
        if (dto.Observation != null) student.Observation = dto.Observation;
        if (dto.MonthlyPrice.HasValue) student.MonthlyPrice = dto.MonthlyPrice.Value;
        if (dto.PaymentDueDay.HasValue)
        {
            student.PaymentDueDay = dto.PaymentDueDay.Value is >= 1 and <= 31
                ? dto.PaymentDueDay.Value
                : null;
        }
        if (dto.IsActive.HasValue) student.IsActive = dto.IsActive.Value;
        if (dto.FirstClassDate.HasValue) student.FirstClassDate = dto.FirstClassDate.Value;

        if (dto.IsActive.HasValue && dto.IsActive.Value)
        {
            student.LastClassDate = null;
        }
        else if (dto.LastClassDate.HasValue)
        {
            student.LastClassDate = dto.LastClassDate.Value;
        }
        else if (dto.IsActive.HasValue && !dto.IsActive.Value && !student.LastClassDate.HasValue)
        {
            student.LastClassDate = DateTime.UtcNow.Date;
        }

        await _studentRepo.UpdateAsync(student);

        if (levelOrSubjectChanged)
        {
            var now = DateTime.UtcNow;
            var openEntries = await _context.StudentLevelHistories
                .Where(h => h.StudentId == student.Id && !h.IsDeleted && h.EndedAt == null)
                .ToListAsync();

            if (openEntries.Count == 0)
            {
                var prevSub = await _subjectRepo.GetByIdAsync(previousSubjectId);
                var prevLvl = await _levelRepo.GetByIdAsync(previousLevelId);
                _context.StudentLevelHistories.Add(new StudentLevelHistory
                {
                    StudentId = student.Id,
                    SubjectId = previousSubjectId,
                    SubjectName = prevSub?.Name ?? "Matéria",
                    LevelId = previousLevelId,
                    LevelName = prevLvl?.Name ?? "Nível",
                    StartedAt = student.FirstClassDate ?? student.CreatedAt,
                    EndedAt = now
                });
            }
            else
            {
                foreach (var open in openEntries)
                {
                    open.EndedAt = now;
                }
            }

            var newSub = await _subjectRepo.GetByIdAsync(student.SubjectId);
            var newLvl = await _levelRepo.GetByIdAsync(student.LevelId);
            _context.StudentLevelHistories.Add(new StudentLevelHistory
            {
                StudentId = student.Id,
                SubjectId = student.SubjectId,
                SubjectName = newSub?.Name ?? "Matéria",
                LevelId = student.LevelId,
                LevelName = newLvl?.Name ?? "Nível",
                StartedAt = now,
                EndedAt = null
            });
            await _context.SaveChangesAsync();
        }

        if (!student.IsActive || student.LastClassDate.HasValue)
        {
            await PurgeFutureLessonsAfterLastClassAsync(student);
        }

        var loaded = await _studentRepo.GetDetailByIdAsync(student.Id);
        return _mapper.Map<StudentResponseDto>(loaded ?? student);
    }

    public async Task DeleteAsync(Guid id, Guid professorId)
    {
        var student = await _studentRepo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");
        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");
        await _studentRepo.DeleteAsync(student);
    }

    public async Task<string> UploadPhotoAsync(Guid id, Guid professorId, Stream stream, string fileName)
    {
        var student = await _studentRepo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");
        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        if (!string.IsNullOrEmpty(student.PhotoUrl))
            _fileStorage.DeleteFile(student.PhotoUrl);

        var photoUrl = await _fileStorage.SaveFileAsync(stream, fileName, "students");
        student.PhotoUrl = photoUrl;
        await _studentRepo.UpdateAsync(student);
        return photoUrl;
    }

    public async Task<string> UploadPhotoBase64Async(Guid id, Guid professorId, string base64)
    {
        var student = await _studentRepo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");
        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        if (string.IsNullOrWhiteSpace(base64))
            throw new ArgumentException("A imagem base64 não foi enviada.");

        // Remover prefixo data:image/...;base64, caso venha do frontend
        var base64Data = base64.Trim();
        var commaIndex = base64Data.IndexOf(',');
        if (commaIndex >= 0)
        {
            base64Data = base64Data.Substring(commaIndex + 1);
        }

        // Normalizar espaços e quebras de linha para evitar erro de Base64
        base64Data = base64Data.Replace(" ", "+").Replace("\r", "").Replace("\n", "");

        var imageBytes = Convert.FromBase64String(base64Data);
        if (imageBytes.Length == 0 || imageBytes.Length > 15 * 1024 * 1024)
            throw new ArgumentException("Tamanho de arquivo de imagem inválido.");

        // Validação binária pura (Magic Bytes) sem depender de bibliotecas nativas C++
        string ext = "jpg";
        if (imageBytes.Length >= 3 && imageBytes[0] == 0xFF && imageBytes[1] == 0xD8 && imageBytes[2] == 0xFF)
        {
            ext = "jpg";
        }
        else if (imageBytes.Length >= 8 && imageBytes[0] == 0x89 && imageBytes[1] == 0x50 && imageBytes[2] == 0x4E && imageBytes[3] == 0x47)
        {
            ext = "png";
        }
        else if (imageBytes.Length >= 12 && imageBytes[0] == 0x52 && imageBytes[1] == 0x49 && imageBytes[2] == 0x46 && imageBytes[3] == 0x46 
                 && imageBytes[8] == 0x57 && imageBytes[9] == 0x45 && imageBytes[10] == 0x42 && imageBytes[11] == 0x50)
        {
            ext = "webp";
        }
        else
        {
            throw new ArgumentException("Formato de imagem inválido. O arquivo enviado deve ser JPEG, PNG ou WebP.");
        }

        byte[] finalBytes = imageBytes;

        // Tentativa resiliente de processamento adicional com SkiaSharp.
        try
        {
            using var data = SKData.CreateCopy(imageBytes);
            using var originalBitmap = SKBitmap.Decode(data);
            if (originalBitmap != null)
            {
                int targetWidth = 400;
                int targetHeight = 400;
                using var resizedBitmap = originalBitmap.Resize(new SKImageInfo(targetWidth, targetHeight), new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear));
                if (resizedBitmap != null)
                {
                    using var image = SKImage.FromBitmap(resizedBitmap);
                    using var encoded = image.Encode(SKEncodedImageFormat.Jpeg, 88) 
                                     ?? image.Encode(SKEncodedImageFormat.Png, 100);
                    if (encoded != null)
                    {
                        finalBytes = encoded.ToArray();
                        ext = "jpg";
                    }
                }
            }
        }
        catch
        {
            // Fallback silencioso mantendo os bytes limpos da imagem
        }

        // PERSISTÊNCIA PERMANENTE NO BANCO DE DADOS:
        // Salva como Data URI diretamente na coluna PhotoUrl da tabela Students.
        string mimeType = ext == "png" ? "image/png" : ext == "webp" ? "image/webp" : "image/jpeg";
        var persistentDataUrl = $"data:{mimeType};base64,{Convert.ToBase64String(finalBytes)}";
        student.PhotoUrl = persistentDataUrl;
        await _studentRepo.UpdateAsync(student);

        return persistentDataUrl;
    }

    public async Task RemovePhotoAsync(Guid id, Guid professorId)
    {
        var student = await _studentRepo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");

        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException();

        if (!string.IsNullOrEmpty(student.PhotoUrl) && student.PhotoUrl.Contains("/uploads/"))
        {
            try { _fileStorage.DeleteFile(student.PhotoUrl); } catch { }
        }

        try
        {
            var avatarsFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "avatars");
            foreach (var ext in new[] { "jpg", "png", "webp" })
            {
                var p = Path.Combine(avatarsFolder, $"{student.Id}.{ext}");
                if (File.Exists(p)) File.Delete(p);
            }
        }
        catch { }

        student.PhotoUrl = null;
        await _studentRepo.UpdateAsync(student);
    }

    private async Task<List<StudentLevelHistoryItemDto>> BuildLevelHistoryAsync(Guid studentId)
    {
        var student = await _context.Students
            .AsNoTracking()
            .Include(s => s.Subject)
            .Include(s => s.Level)
            .FirstOrDefaultAsync(s => s.Id == studentId && !s.IsDeleted)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");

        var entries = await _context.StudentLevelHistories
            .Where(h => h.StudentId == studentId && !h.IsDeleted)
            .OrderBy(h => h.StartedAt)
            .ToListAsync();

        // Garante que exista pelo menos o registro do nível atual
        if (entries.Count == 0)
        {
            var initial = new StudentLevelHistory
            {
                StudentId = student.Id,
                SubjectId = student.SubjectId,
                SubjectName = student.Subject?.Name ?? "Matéria",
                LevelId = student.LevelId,
                LevelName = student.Level?.Name ?? "Nível",
                StartedAt = student.FirstClassDate ?? student.CreatedAt,
                EndedAt = null
            };
            _context.StudentLevelHistories.Add(initial);
            await _context.SaveChangesAsync();
            entries.Add(initial);
        }

        var lessons = await _context.Lessons
            .AsNoTracking()
            .Where(l => l.StudentId == studentId && !l.IsDeleted)
            .ToListAsync();

        var onlineActivities = await _context.StudentActivities
            .AsNoTracking()
            .Include(sa => sa.TemplateActivity)
            .Where(sa => sa.StudentId == studentId && !sa.IsDeleted)
            .ToListAsync();

        var exams = await _context.Exams
            .AsNoTracking()
            .Where(e => e.StudentId == studentId && !e.IsDeleted)
            .ToListAsync();

        var exercises = await _context.Exercises
            .AsNoTracking()
            .Where(e => e.StudentId == studentId && !e.IsDeleted)
            .ToListAsync();

        var allAssessments = new List<(StudentLevelHistoryAssessmentDto Dto, DateTime EffectiveDate)>();

        foreach (var sa in onlineActivities)
        {
            var eff = GetEffectiveAssessmentDate(sa.ScheduledAt, sa.CompletedAt, sa.CreatedAt, true);
            allAssessments.Add((new StudentLevelHistoryAssessmentDto
            {
                Id = sa.Id,
                Title = sa.TemplateActivity?.Title ?? "Atividade Online",
                Type = sa.TemplateActivity?.Type ?? "exercise",
                IsOnline = true,
                ScheduledAt = sa.ScheduledAt,
                CompletedAt = sa.CompletedAt,
                Grade = sa.Status == "completed" ? sa.Grade : null,
                MaxGrade = sa.MaxGrade,
                Status = sa.Status
            }, eff));
        }

        foreach (var ex in exams)
        {
            var eff = GetEffectiveAssessmentDate(ex.ScheduledAt, null, ex.CreatedAt, false);
            allAssessments.Add((new StudentLevelHistoryAssessmentDto
            {
                Id = ex.Id,
                Title = ex.Title,
                Type = "exam",
                IsOnline = false,
                ScheduledAt = ex.ScheduledAt,
                CompletedAt = null,
                Grade = ex.Grade,
                MaxGrade = ex.MaxGrade,
                Status = ex.Grade.HasValue ? "completed" : "pending"
            }, eff));
        }

        foreach (var exe in exercises)
        {
            var eff = GetEffectiveAssessmentDate(exe.ScheduledAt, null, exe.CreatedAt, false);
            allAssessments.Add((new StudentLevelHistoryAssessmentDto
            {
                Id = exe.Id,
                Title = exe.Title,
                Type = "exercise",
                IsOnline = false,
                ScheduledAt = exe.ScheduledAt,
                CompletedAt = null,
                Grade = exe.Grade,
                MaxGrade = exe.MaxGrade,
                Status = exe.Grade.HasValue ? "completed" : "pending"
            }, eff));
        }

        var singlePeriod = entries.Count == 1;
        var result = new List<StudentLevelHistoryItemDto>();

        for (int i = 0; i < entries.Count; i++)
        {
            var entry = entries[i];
            var isFirst = i == 0;
            var isCurrent = entry.EndedAt == null;
            var periodStart = entry.StartedAt;
            var periodEnd = entry.EndedAt ?? DateTime.MaxValue;

            bool InPeriod(DateTime dt)
            {
                if (singlePeriod) return true;
                if (isFirst && dt < periodStart) return true;
                return dt >= periodStart && dt < periodEnd;
            }

            var periodLessons = lessons.Where(l => InPeriod(l.ScheduledAt)).ToList();
            var completedLessons = periodLessons.Count(l => l.Status == "completed");
            var cancelledLessons = periodLessons.Count(l => l.Status == "cancelled");
            var countedLessons = completedLessons + cancelledLessons;
            var attendanceRate = countedLessons > 0
                ? (int)Math.Round((double)completedLessons / countedLessons * 100)
                : 100;

            var periodAssessments = allAssessments
                .Where(a => InPeriod(a.EffectiveDate))
                .OrderByDescending(a => a.Dto.ScheduledAt)
                .Select(a => a.Dto)
                .ToList();

            var graded = periodAssessments
                .Where(a => a.Grade.HasValue)
                .Select(a =>
                {
                    var max = a.MaxGrade > 0 ? (double)a.MaxGrade : 10.0;
                    return ((double)a.Grade!.Value / max) * 10.0;
                })
                .ToList();

            double? avgGrade = graded.Count > 0 ? Math.Round(graded.Average(), 1) : null;

            result.Add(new StudentLevelHistoryItemDto
            {
                Id = entry.Id,
                StudentId = entry.StudentId,
                SubjectId = entry.SubjectId,
                SubjectName = entry.SubjectName,
                LevelId = entry.LevelId,
                LevelName = entry.LevelName,
                StartedAt = entry.StartedAt,
                EndedAt = entry.EndedAt,
                IsCurrent = isCurrent,
                Notes = entry.Notes,
                TotalLessons = periodLessons.Count,
                CompletedLessons = completedLessons,
                CancelledLessons = cancelledLessons,
                AttendanceRate = attendanceRate,
                AssessmentsCount = periodAssessments.Count,
                AverageGrade = avgGrade,
                Assessments = periodAssessments
            });
        }

        return result
            .OrderByDescending(r => r.IsCurrent)
            .ThenByDescending(r => r.StartedAt)
            .ToList();
    }

    public async Task<List<StudentLevelHistoryItemDto>> GetLevelHistoryAsync(Guid studentId, Guid professorId)
    {
        var student = await _studentRepo.GetByIdAsync(studentId)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");
        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        return await BuildLevelHistoryAsync(studentId);
    }

    public async Task<List<StudentLevelHistoryItemDto>> GetLevelHistoryPublicAsync(Guid studentId)
    {
        return await BuildLevelHistoryAsync(studentId);
    }

    public async Task<StudentLevelHistoryItemDto> AddLevelHistoryAsync(Guid studentId, Guid professorId, CreateStudentLevelHistoryDto dto)
    {
        var student = await _studentRepo.GetByIdAsync(studentId)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");
        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var subject = await _subjectRepo.GetByIdAsync(dto.SubjectId)
            ?? throw new KeyNotFoundException("Matéria não encontrada.");
        var level = await _levelRepo.GetByIdAsync(dto.LevelId)
            ?? throw new KeyNotFoundException("Nível não encontrado.");

        var entry = new StudentLevelHistory
        {
            StudentId = studentId,
            SubjectId = subject.Id,
            SubjectName = subject.Name,
            LevelId = level.Id,
            LevelName = level.Name,
            StartedAt = dto.StartedAt,
            EndedAt = dto.EndedAt,
            Notes = string.IsNullOrWhiteSpace(dto.Notes) ? null : dto.Notes.Trim()
        };

        _context.StudentLevelHistories.Add(entry);
        await _context.SaveChangesAsync();

        var all = await BuildLevelHistoryAsync(studentId);
        return all.First(h => h.Id == entry.Id);
    }

    public async Task<StudentLevelHistoryItemDto> UpdateLevelHistoryAsync(Guid studentId, Guid historyId, Guid professorId, UpdateStudentLevelHistoryDto dto)
    {
        var student = await _studentRepo.GetByIdAsync(studentId)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");
        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var entry = await _context.StudentLevelHistories
            .FirstOrDefaultAsync(h => h.Id == historyId && h.StudentId == studentId && !h.IsDeleted)
            ?? throw new KeyNotFoundException("Registro de histórico não encontrado.");

        if (dto.SubjectId.HasValue && dto.SubjectId.Value != Guid.Empty)
        {
            var subject = await _subjectRepo.GetByIdAsync(dto.SubjectId.Value);
            if (subject != null)
            {
                entry.SubjectId = subject.Id;
                entry.SubjectName = subject.Name;
            }
        }
        if (dto.LevelId.HasValue && dto.LevelId.Value != Guid.Empty)
        {
            var level = await _levelRepo.GetByIdAsync(dto.LevelId.Value);
            if (level != null)
            {
                entry.LevelId = level.Id;
                entry.LevelName = level.Name;
            }
        }
        if (dto.StartedAt.HasValue) entry.StartedAt = dto.StartedAt.Value;
        if (dto.EndedAt.HasValue) entry.EndedAt = dto.EndedAt.Value;
        if (dto.Notes != null) entry.Notes = string.IsNullOrWhiteSpace(dto.Notes) ? null : dto.Notes.Trim();

        await _context.SaveChangesAsync();

        var all = await BuildLevelHistoryAsync(studentId);
        return all.First(h => h.Id == entry.Id);
    }

    public async Task DeleteLevelHistoryAsync(Guid studentId, Guid historyId, Guid professorId)
    {
        var student = await _studentRepo.GetByIdAsync(studentId)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");
        if (student.ProfessorId != professorId)
            throw new UnauthorizedAccessException("Acesso negado.");

        var entry = await _context.StudentLevelHistories
            .FirstOrDefaultAsync(h => h.Id == historyId && h.StudentId == studentId && !h.IsDeleted)
            ?? throw new KeyNotFoundException("Registro de histórico não encontrado.");

        entry.IsDeleted = true;
        await _context.SaveChangesAsync();
    }
}
