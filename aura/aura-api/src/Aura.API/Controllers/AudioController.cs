using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Aura.Domain.Entities;
using Aura.Infrastructure.Data;

namespace Aura.API.Controllers;

[ApiController]
public class AudioController : BaseApiController
{
    private readonly AuraDbContext _context;

    // Limite enxuto: com compressão Opus/MP3 mono a 20-24kbps no cliente, 2 minutos pesam ~300-400 KB.
    // Permitimos até 3.5 MB como margem segura para qualquer navegador.
    private const long MaxAudioBytes = 3_500_000;

    private static readonly HashSet<string> AllowedMimePrefixes = new(StringComparer.OrdinalIgnoreCase)
    {
        "audio/webm",
        "audio/ogg",
        "audio/mpeg",
        "audio/mp3",
        "audio/mp4",
        "audio/x-m4a",
        "audio/aac",
        "audio/wav",
        "audio/x-wav",
        "video/webm", // alguns navegadores rotulam MediaRecorder opus como video/webm
        "video/mp4"   // iOS Safari ocasionalmente usa video/mp4 em gravações de áudio
    };

    public AudioController(AuraDbContext context)
    {
        _context = context;
    }

    private static string NormalizeAudioMime(string? rawMime, string? fileName)
    {
        var baseMime = (rawMime ?? string.Empty).Split(';')[0].Trim().ToLowerInvariant();
        if (baseMime == "video/webm") return "audio/webm";
        if (baseMime == "video/mp4" || baseMime == "audio/x-m4a") return "audio/mp4";
        if (baseMime == "audio/mp3") return "audio/mpeg";
        if (baseMime == "audio/x-wav") return "audio/wav";
        if (!string.IsNullOrEmpty(baseMime) && baseMime.StartsWith("audio/")) return baseMime;

        var ext = Path.GetExtension(fileName ?? string.Empty).ToLowerInvariant();
        return ext switch
        {
            ".mp3" => "audio/mpeg",
            ".m4a" or ".mp4" or ".aac" => "audio/mp4",
            ".ogg" or ".opus" => "audio/ogg",
            ".wav" => "audio/wav",
            _ => "audio/webm"
        };
    }

    private static bool IsValidAudioMime(string? rawMime, string? fileName)
    {
        var baseMime = (rawMime ?? string.Empty).Split(';')[0].Trim();
        if (!string.IsNullOrEmpty(baseMime) && AllowedMimePrefixes.Contains(baseMime))
            return true;

        var ext = Path.GetExtension(fileName ?? string.Empty).ToLowerInvariant();
        return ext is ".webm" or ".ogg" or ".opus" or ".mp3" or ".m4a" or ".mp4" or ".aac" or ".wav";
    }

    private static Guid? TryExtractAudioId(string? audioUrl)
    {
        if (string.IsNullOrWhiteSpace(audioUrl)) return null;
        var clean = audioUrl.Split('?')[0].TrimEnd('/');
        var lastSeg = clean.Split('/').LastOrDefault();
        return Guid.TryParse(lastSeg, out var id) ? id : null;
    }

    [HttpPost("api/audio/upload")]
    [RequestSizeLimit(MaxAudioBytes + 256_000)]
    public async Task<ActionResult> UploadProfessorAudio(
        [FromForm] IFormFile? file,
        [FromForm] int durationSeconds = 0,
        [FromForm] string contextType = "sheet",
        [FromForm] string? previousAudioUrl = null)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Nenhum arquivo de áudio enviado." });

        if (file.Length > MaxAudioBytes)
            return BadRequest(new { message = "O áudio excede o tamanho máximo permitido (3,5 MB). Tente um áudio mais curto." });

        if (!IsValidAudioMime(file.ContentType, file.FileName))
            return BadRequest(new { message = "Formato de áudio não suportado. Use WebM, MP3, M4A, OGG ou WAV." });

        var professorId = GetProfessorId();

        // Se estiver substituindo um áudio recém-enviado do mesmo professor, remove o anterior para não sobrar lixo
        var prevId = TryExtractAudioId(previousAudioUrl);
        if (prevId.HasValue)
        {
            var oldAsset = await _context.AudioAssets
                .FirstOrDefaultAsync(a => a.Id == prevId.Value && a.ProfessorId == professorId);
            if (oldAsset != null)
            {
                _context.AudioAssets.Remove(oldAsset);
            }
        }

        await using var ms = new MemoryStream((int)file.Length);
        await file.CopyToAsync(ms);
        var bytes = ms.ToArray();

        var normalizedContext = contextType is "sheet" or "question" ? contextType : "sheet";
        var normalizedMime = NormalizeAudioMime(file.ContentType, file.FileName);

        var asset = new AudioAsset
        {
            ProfessorId = professorId,
            ContextType = normalizedContext,
            ContentType = normalizedMime,
            FileName = string.IsNullOrWhiteSpace(file.FileName) ? "audio.webm" : Path.GetFileName(file.FileName),
            DurationSeconds = Math.Clamp(durationSeconds, 0, 600),
            SizeBytes = bytes.Length,
            Data = bytes
        };

        _context.AudioAssets.Add(asset);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            id = asset.Id,
            url = $"/api/public/audio/{asset.Id}",
            sizeBytes = asset.SizeBytes,
            durationSeconds = asset.DurationSeconds,
            contentType = asset.ContentType
        });
    }

    [HttpDelete("api/audio/{id:guid}")]
    public async Task<IActionResult> DeleteAudio(Guid id)
    {
        var professorId = GetProfessorId();
        var asset = await _context.AudioAssets
            .FirstOrDefaultAsync(a => a.Id == id && a.ProfessorId == professorId);

        if (asset == null)
            return NotFound(new { message = "Áudio não encontrado." });

        // Se for áudio de resposta de aluno, também limpa a referência em StudentAnswers
        if (asset.StudentActivityId.HasValue)
        {
            var urlSuffix = $"/api/public/audio/{id}";
            var linkedAnswers = await _context.StudentAnswers
                .Where(ans => ans.StudentActivityId == asset.StudentActivityId.Value && ans.StudentAudioUrl != null && ans.StudentAudioUrl.Contains(id.ToString()))
                .ToListAsync();
            foreach (var ans in linkedAnswers)
            {
                ans.StudentAudioUrl = null;
            }
        }

        _context.AudioAssets.Remove(asset);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("api/public/audio/student-answer/{activityId:guid}")]
    [AllowAnonymous]
    [EnableRateLimiting("public")]
    [RequestSizeLimit(MaxAudioBytes + 256_000)]
    public async Task<ActionResult> UploadStudentAnswerAudio(
        Guid activityId,
        [FromForm] IFormFile? file,
        [FromForm] int durationSeconds = 0,
        [FromForm] string? previousAudioUrl = null)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Nenhum áudio enviado." });

        if (file.Length > MaxAudioBytes)
            return BadRequest(new { message = "O áudio excede o limite de tamanho. Grave um áudio de até 90 segundos." });

        if (!IsValidAudioMime(file.ContentType, file.FileName))
            return BadRequest(new { message = "Formato de áudio não suportado." });

        var activity = await _context.StudentActivities
            .Include(sa => sa.Student)
            .Include(sa => sa.Answers)
            .FirstOrDefaultAsync(sa => sa.Id == activityId && !sa.IsDeleted);

        if (activity == null || activity.Student == null)
            return NotFound(new { message = "Atividade não encontrada." });

        if (activity.Status != "pending")
            return BadRequest(new { message = "Esta atividade já foi entregue e não aceita novos áudios." });

        var allowsAudio = activity.Answers.Any(a => a.QuestionType == "writing" && (a.AudioAnswerMode == "optional" || a.AudioAnswerMode == "required"));
        if (!allowsAudio)
            return BadRequest(new { message = "Esta atividade não solicita respostas em áudio." });

        // Se o aluno regravou a resposta antes de entregar, apaga fisicamente a gravação anterior para economizar espaço
        var prevId = TryExtractAudioId(previousAudioUrl);
        if (prevId.HasValue)
        {
            var prevAsset = await _context.AudioAssets
                .FirstOrDefaultAsync(a => a.Id == prevId.Value && a.StudentActivityId == activityId && a.ContextType == "answer");
            if (prevAsset != null)
            {
                _context.AudioAssets.Remove(prevAsset);
            }
        }

        await using var ms = new MemoryStream((int)file.Length);
        await file.CopyToAsync(ms);
        var bytes = ms.ToArray();
        var normalizedMime = NormalizeAudioMime(file.ContentType, file.FileName);

        var asset = new AudioAsset
        {
            ProfessorId = activity.Student.ProfessorId,
            StudentId = activity.StudentId,
            StudentActivityId = activity.Id,
            ContextType = "answer",
            ContentType = normalizedMime,
            FileName = string.IsNullOrWhiteSpace(file.FileName) ? "resposta.webm" : Path.GetFileName(file.FileName),
            DurationSeconds = Math.Clamp(durationSeconds, 0, 180),
            SizeBytes = bytes.Length,
            Data = bytes
        };

        _context.AudioAssets.Add(asset);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            id = asset.Id,
            url = $"/api/public/audio/{asset.Id}",
            sizeBytes = asset.SizeBytes,
            durationSeconds = asset.DurationSeconds,
            contentType = asset.ContentType
        });
    }

    [HttpGet("api/public/audio/{id:guid}")]
    [AllowAnonymous]
    [ResponseCache(Duration = 86400, Location = ResponseCacheLocation.Any)]
    public async Task<IActionResult> StreamAudio(Guid id)
    {
        var asset = await _context.AudioAssets
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted);

        if (asset == null || asset.Data.Length == 0)
            return NotFound("Áudio não encontrado.");

        // enableRangeProcessing: true permite seek (avançar/voltar) e reprodução perfeita no iOS Safari e Android Chrome
        return File(asset.Data, asset.ContentType, enableRangeProcessing: true);
    }
}
