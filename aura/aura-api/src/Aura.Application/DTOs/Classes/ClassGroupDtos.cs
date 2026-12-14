namespace Aura.Application.DTOs.Classes;

public class ClassGroupMemberDto
{
    public Guid StudentId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? PhotoUrl { get; set; }
    public bool IsActive { get; set; }
    public string? SubjectName { get; set; }
    public string? LevelName { get; set; }
    public int AttendanceRate { get; set; }
    public double? AverageGrade { get; set; }
    public DateTime JoinedAt { get; set; }
}

public class ClassGroupResponseDto
{
    public Guid Id { get; set; }
    public Guid ProfessorId { get; set; }
    public Guid SubjectId { get; set; }
    public Guid LevelId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? SubjectName { get; set; }
    public string? LevelName { get; set; }
    public bool IsActive { get; set; }
    public int MembersCount { get; set; }
    public int AttendanceRate { get; set; }
    public double? AverageGrade { get; set; }
    public List<ClassGroupMemberDto> MembersPreview { get; set; } = new();
    public DateTime CreatedAt { get; set; }
}

public class ClassGroupLessonAttendanceDto
{
    public Guid LessonId { get; set; }
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string? StudentPhotoUrl { get; set; }
    public string Status { get; set; } = "scheduled";
}

public class ClassGroupLessonDto
{
    public Guid GroupLessonId { get; set; }
    public Guid ClassGroupId { get; set; }
    public string? Title { get; set; }
    public DateTime ScheduledAt { get; set; }
    public int DurationMinutes { get; set; }
    public string Status { get; set; } = "scheduled";
    public string? Notes { get; set; }
    public int PresentCount { get; set; }
    public int AbsentCount { get; set; }
    public int TotalCount { get; set; }
    public List<ClassGroupLessonAttendanceDto> Attendances { get; set; } = new();
}

public class ClassGroupScheduleDto
{
    public Guid GroupScheduleId { get; set; }
    public Guid ClassGroupId { get; set; }
    public int DayOfWeek { get; set; }
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public string Frequency { get; set; } = "weekly";
    public bool IsRecurring { get; set; }
    public DateTime ValidFrom { get; set; }
    public DateTime? ValidUntil { get; set; }
    public int StudentCount { get; set; }
}

public class ClassGroupOnlineActivityItemDto
{
    public Guid StudentActivityId { get; set; }
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string? StudentPhotoUrl { get; set; }
    public string Status { get; set; } = "pending";
    public decimal? Grade { get; set; }
    public decimal MaxGrade { get; set; }
    public DateTime? CompletedAt { get; set; }
}

public class ClassGroupOnlineActivityBatchDto
{
    public Guid BatchId { get; set; }
    public Guid TemplateActivityId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Type { get; set; } = "exercise";
    public DateTime ScheduledAt { get; set; }
    public decimal MaxGrade { get; set; }
    public int TotalStudents { get; set; }
    public int CompletedCount { get; set; }
    public int PendingGradingCount { get; set; }
    public double? AverageGrade { get; set; }
    public List<ClassGroupOnlineActivityItemDto> Items { get; set; } = new();
}

public class ClassGroupManualAssessmentItemDto
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public string StudentName { get; set; } = string.Empty;
    public string? StudentPhotoUrl { get; set; }
    public decimal? Grade { get; set; }
    public decimal MaxGrade { get; set; }
    public string? Notes { get; set; }
}

public class ClassGroupManualAssessmentBatchDto
{
    public Guid BatchId { get; set; }
    public string AssessmentType { get; set; } = "exam"; // "exam" | "exercise"
    public string Title { get; set; } = string.Empty;
    public DateTime ScheduledAt { get; set; }
    public decimal MaxGrade { get; set; }
    public string? Notes { get; set; }
    public int TotalStudents { get; set; }
    public int GradedCount { get; set; }
    public double? AverageGrade { get; set; }
    public List<ClassGroupManualAssessmentItemDto> Items { get; set; } = new();
}

public class ClassGroupDetailDto : ClassGroupResponseDto
{
    public List<ClassGroupMemberDto> Members { get; set; } = new();
    public List<ClassGroupLessonDto> Lessons { get; set; } = new();
    public List<ClassGroupScheduleDto> Schedules { get; set; } = new();
    public List<ClassGroupOnlineActivityBatchDto> OnlineActivities { get; set; } = new();
    public List<ClassGroupManualAssessmentBatchDto> ManualAssessments { get; set; } = new();
    public List<Guid> ReleasedSheetIds { get; set; } = new();
}

public class CreateClassGroupDto
{
    public string Name { get; set; } = string.Empty;
    public Guid SubjectId { get; set; }
    public Guid LevelId { get; set; }
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
    public List<Guid> StudentIds { get; set; } = new();
}

public class UpdateClassGroupDto
{
    public string? Name { get; set; }
    public Guid? SubjectId { get; set; }
    public Guid? LevelId { get; set; }
    public string? Description { get; set; }
    public bool? IsActive { get; set; }
}

public class AddClassGroupMembersDto
{
    public List<Guid> StudentIds { get; set; } = new();
    public bool SyncActiveSchedules { get; set; } = true;
}

public class StudentAttendanceEntryDto
{
    public Guid StudentId { get; set; }
    public string Status { get; set; } = "completed"; // "completed" | "cancelled" | "scheduled" | "holiday"
}

public class CreateClassGroupLessonDto
{
    public string? Title { get; set; }
    public DateTime ScheduledAt { get; set; }
    public int DurationMinutes { get; set; } = 60;
    public string Status { get; set; } = "scheduled";
    public string? Notes { get; set; }
    public List<StudentAttendanceEntryDto>? Attendances { get; set; }
}

public class UpdateClassGroupLessonDto
{
    public string? Title { get; set; }
    public DateTime? ScheduledAt { get; set; }
    public int? DurationMinutes { get; set; }
    public string? Status { get; set; }
    public string? Notes { get; set; }
    public List<StudentAttendanceEntryDto>? Attendances { get; set; }
}

public class CreateClassGroupScheduleDto
{
    public int DayOfWeek { get; set; }
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public string Frequency { get; set; } = "weekly";
    public bool IsRecurring { get; set; } = true;
    public DateTime ValidFrom { get; set; }
    public DateTime? ValidUntil { get; set; }
}

public class UpdateClassGroupScheduleDto
{
    public int? DayOfWeek { get; set; }
    public string? StartTime { get; set; }
    public string? EndTime { get; set; }
    public string? Frequency { get; set; }
    public bool? IsRecurring { get; set; }
    public DateTime? ValidFrom { get; set; }
    public DateTime? ValidUntil { get; set; }
}

public class EndClassGroupScheduleDto
{
    public DateTime EndDate { get; set; }
}

public class AssignClassGroupActivityDto
{
    public Guid TemplateActivityId { get; set; }
    public DateTime? ScheduledAt { get; set; }
}

public class StudentManualGradeInputDto
{
    public Guid StudentId { get; set; }
    public decimal? Grade { get; set; }
    public string? Notes { get; set; }
}

public class CreateClassGroupManualAssessmentDto
{
    public string AssessmentType { get; set; } = "exam"; // "exam" | "exercise"
    public string Title { get; set; } = string.Empty;
    public DateTime ScheduledAt { get; set; }
    public decimal MaxGrade { get; set; } = 10;
    public string? Notes { get; set; }
    public List<StudentManualGradeInputDto>? StudentGrades { get; set; }
}

public class UpdateClassGroupManualAssessmentGradesDto
{
    public string AssessmentType { get; set; } = "exam";
    public string? Title { get; set; }
    public DateTime? ScheduledAt { get; set; }
    public decimal? MaxGrade { get; set; }
    public string? Notes { get; set; }
    public List<StudentManualGradeInputDto> StudentGrades { get; set; } = new();
}
