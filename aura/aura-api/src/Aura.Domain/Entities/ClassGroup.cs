namespace Aura.Domain.Entities;

public class ClassGroup : BaseEntity
{
    public Guid ProfessorId { get; set; }
    public Guid SubjectId { get; set; }
    public Guid LevelId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;

    public virtual Professor Professor { get; set; } = null!;
    public virtual Subject Subject { get; set; } = null!;
    public virtual Level Level { get; set; } = null!;
    public virtual ICollection<ClassGroupStudent> Members { get; set; } = new List<ClassGroupStudent>();
}

public class ClassGroupStudent
{
    public Guid ClassGroupId { get; set; }
    public Guid StudentId { get; set; }
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;

    public virtual ClassGroup ClassGroup { get; set; } = null!;
    public virtual Student Student { get; set; } = null!;
}
