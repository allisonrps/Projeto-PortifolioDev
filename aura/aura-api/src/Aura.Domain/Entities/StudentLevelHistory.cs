namespace Aura.Domain.Entities;

public class StudentLevelHistory : BaseEntity
{
    public Guid StudentId { get; set; }
    public Guid SubjectId { get; set; }
    public string SubjectName { get; set; } = string.Empty;
    public Guid LevelId { get; set; }
    public string LevelName { get; set; } = string.Empty;
    public DateTime StartedAt { get; set; }
    public DateTime? EndedAt { get; set; }
    public string? Notes { get; set; }

    public virtual Student Student { get; set; } = null!;
}
