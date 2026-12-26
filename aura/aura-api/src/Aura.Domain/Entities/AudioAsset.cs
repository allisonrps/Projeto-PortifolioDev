namespace Aura.Domain.Entities;

public class AudioAsset : BaseEntity
{
    public Guid ProfessorId { get; set; }
    public Guid? StudentId { get; set; }
    public Guid? StudentActivityId { get; set; }
    public string ContextType { get; set; } = "sheet"; // "sheet" | "question" | "answer"
    public string ContentType { get; set; } = "audio/webm";
    public string? FileName { get; set; }
    public int DurationSeconds { get; set; }
    public int SizeBytes { get; set; }
    public byte[] Data { get; set; } = Array.Empty<byte>();
}
