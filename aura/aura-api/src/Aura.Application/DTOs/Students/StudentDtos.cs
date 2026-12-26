namespace Aura.Application.DTOs.Students;

public class CreateStudentDto
{
    public string Name { get; set; } = string.Empty;
    public DateTime? BirthDate { get; set; }
    public string? Phone { get; set; }
    public string? GuardianName { get; set; }
    public string? GuardianPhone { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? Country { get; set; }
    public Guid SubjectId { get; set; }
    public Guid LevelId { get; set; }
    public string? Observation { get; set; }
    public decimal MonthlyPrice { get; set; }
    public int? PaymentDueDay { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime? FirstClassDate { get; set; }
    public DateTime? LastClassDate { get; set; }
}

public class UpdateStudentDto
{
    public string? Name { get; set; }
    public DateTime? BirthDate { get; set; }
    public string? Phone { get; set; }
    public string? GuardianName { get; set; }
    public string? GuardianPhone { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? Country { get; set; }
    public Guid? SubjectId { get; set; }
    public Guid? LevelId { get; set; }
    public string? Observation { get; set; }
    public decimal? MonthlyPrice { get; set; }
    public int? PaymentDueDay { get; set; }
    public bool? IsActive { get; set; }
    public DateTime? FirstClassDate { get; set; }
    public DateTime? LastClassDate { get; set; }
}

public class StudentResponseDto
{
    public Guid Id { get; set; }
    public Guid ProfessorId { get; set; }
    public Guid SubjectId { get; set; }
    public Guid LevelId { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTime? BirthDate { get; set; }
    public string? Phone { get; set; }
    public string? GuardianName { get; set; }
    public string? GuardianPhone { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? Country { get; set; }
    public string? Observation { get; set; }
    public string? PhotoUrl { get; set; }
    public string? SubjectName { get; set; }
    public string? LevelName { get; set; }
    public decimal MonthlyPrice { get; set; }
    public int? PaymentDueDay { get; set; }
    public bool IsActive { get; set; }
    public DateTime? FirstClassDate { get; set; }
    public DateTime? LastClassDate { get; set; }
    public int AttendanceRate { get; set; }
    public double? AverageGrade { get; set; }
    public DateTime? CurrentLevelStartedAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class StudentDetailDto : StudentResponseDto
{
    public List<LessonResponseDto> Lessons { get; set; } = new();
    public List<PaymentResponseDto> Payments { get; set; } = new();
    public List<ExamResponseDto> Exams { get; set; } = new();
    public List<ExerciseResponseDto> Exercises { get; set; } = new();
}

public class StudentLevelHistoryAssessmentDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Type { get; set; } = "exam"; // "exam" | "exercise"
    public bool IsOnline { get; set; }
    public DateTime ScheduledAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public decimal? Grade { get; set; }
    public decimal MaxGrade { get; set; }
    public string Status { get; set; } = "completed";
}

public class StudentLevelHistoryItemDto
{
    public Guid Id { get; set; }
    public Guid StudentId { get; set; }
    public Guid SubjectId { get; set; }
    public string SubjectName { get; set; } = string.Empty;
    public Guid LevelId { get; set; }
    public string LevelName { get; set; } = string.Empty;
    public DateTime StartedAt { get; set; }
    public DateTime? EndedAt { get; set; }
    public bool IsCurrent { get; set; }
    public string? Notes { get; set; }
    public int TotalLessons { get; set; }
    public int CompletedLessons { get; set; }
    public int CancelledLessons { get; set; }
    public int AttendanceRate { get; set; }
    public int AssessmentsCount { get; set; }
    public double? AverageGrade { get; set; }
    public List<StudentLevelHistoryAssessmentDto> Assessments { get; set; } = new();
}

public class CreateStudentLevelHistoryDto
{
    public Guid SubjectId { get; set; }
    public Guid LevelId { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime? EndedAt { get; set; }
    public string? Notes { get; set; }
}

public class UpdateStudentLevelHistoryDto
{
    public Guid? SubjectId { get; set; }
    public Guid? LevelId { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? EndedAt { get; set; }
    public string? Notes { get; set; }
}
