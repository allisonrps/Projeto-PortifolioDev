using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Aura.Domain.Entities;
using Aura.Infrastructure.Data;
using Aura.Application.Services;
using Aura.Application.DTOs.Certificates;
using SkiaSharp;

namespace Aura.API.Controllers;

[Route("api")]
public class CertificatesController : BaseApiController
{
    private readonly AuraDbContext _context;
    private readonly IFileStorageService _fileStorage;
    private readonly IWebHostEnvironment _env;
    private const long MaxFileSizeBytes = 15 * 1024 * 1024; // 15 MB

    public CertificatesController(AuraDbContext context, IFileStorageService fileStorage, IWebHostEnvironment env)
    {
        _context = context;
        _fileStorage = fileStorage;
        _env = env;
    }

    private static string BuildFileEndpointUrl(Guid certificateId)
        => $"/api/public/certificates/{certificateId}/file";

    [HttpGet("students/{studentId}/certificates")]
    public async Task<ActionResult> GetByStudent(Guid studentId)
    {
        var professorId = GetProfessorId();
        var student = await _context.Students
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == studentId && s.ProfessorId == professorId && !s.IsDeleted);

        if (student == null)
            return NotFound("Aluno não encontrado ou acesso não autorizado.");

        var certs = await _context.Certificates
            .AsNoTracking()
            .Where(c => c.StudentId == studentId && c.ProfessorId == professorId && !c.IsDeleted)
            .OrderByDescending(c => c.IssueDate)
            .Select(c => new
            {
                c.Id,
                c.StudentId,
                c.Title,
                c.Description,
                c.FileType,
                c.FileName,
                c.IssueDate,
                c.CreatedAt,
                IsPdfByUrl = c.FileUrl.StartsWith("data:application/pdf") || c.FileUrl.EndsWith(".pdf")
            })
            .ToListAsync();

        var result = certs.Select(c => new CertificateDto
        {
            Id = c.Id,
            StudentId = c.StudentId,
            StudentName = student.Name,
            Title = c.Title,
            Description = c.Description,
            FileUrl = BuildFileEndpointUrl(c.Id),
            FileType = c.FileType ?? (c.IsPdfByUrl ? "pdf" : "image"),
            FileName = c.FileName,
            IssueDate = c.IssueDate,
            CreatedAt = c.CreatedAt
        }).ToList();

        return Ok(result);
    }

    [HttpGet("public/certificates/{id}/file")]
    [AllowAnonymous]
    [EnableRateLimiting("public")]
    [ResponseCache(Duration = 86400, Location = ResponseCacheLocation.Any)]
    public async Task<IActionResult> GetCertificateFile(Guid id)
    {
        var cert = await _context.Certificates
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id && !c.IsDeleted);

        if (cert == null || string.IsNullOrEmpty(cert.FileUrl))
            return NotFound("Certificado não encontrado.");

        // 1. Armazenamento permanente em banco (Data URI)
        if (cert.FileUrl.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
        {
            var commaIndex = cert.FileUrl.IndexOf(',');
            if (commaIndex > 5)
            {
                var header = cert.FileUrl.Substring(5, commaIndex - 5); // ex: image/jpeg;base64
                var mimeType = header.Split(';')[0].Trim();
                if (string.IsNullOrWhiteSpace(mimeType))
                    mimeType = cert.FileType == "pdf" ? "application/pdf" : "image/jpeg";

                var base64 = cert.FileUrl.Substring(commaIndex + 1);
                var bytes = Convert.FromBase64String(base64);

                Response.Headers.ContentDisposition = $"inline; filename=\"{SanitizeHeaderFileName(cert.FileName, mimeType)}\"";
                return File(bytes, mimeType);
            }
        }

        // 2. Fallback para arquivos legados ainda presentes em disco local
        if (cert.FileUrl.Contains("/uploads/", StringComparison.OrdinalIgnoreCase))
        {
            var relativePath = cert.FileUrl.Split('?')[0].TrimStart('/');
            var fullPath = Path.Combine(_env.ContentRootPath, "wwwroot", relativePath);
            if (System.IO.File.Exists(fullPath))
            {
                var ext = Path.GetExtension(fullPath).ToLowerInvariant();
                var mime = ext switch
                {
                    ".pdf" => "application/pdf",
                    ".png" => "image/png",
                    ".webp" => "image/webp",
                    ".gif" => "image/gif",
                    _ => "image/jpeg"
                };
                return PhysicalFile(fullPath, mime);
            }
        }

        return NotFound("O arquivo deste certificado não está mais disponível no servidor. Reenvie o certificado para salvá-lo permanentemente.");
    }

    private static string SanitizeHeaderFileName(string? fileName, string mimeType)
    {
        var defaultExt = mimeType switch
        {
            "application/pdf" => ".pdf",
            "image/png" => ".png",
            "image/webp" => ".webp",
            "image/gif" => ".gif",
            _ => ".jpg"
        };
        var raw = string.IsNullOrWhiteSpace(fileName) ? $"certificado{defaultExt}" : Path.GetFileName(fileName);
        return raw.Replace("\"", "").Replace("\r", "").Replace("\n", "");
    }

    [HttpPost("students/{studentId}/certificates")]
    [RequestSizeLimit(MaxFileSizeBytes)]
    public async Task<ActionResult> Create(
        Guid studentId,
        [FromForm] string title,
        [FromForm] string? description,
        [FromForm] DateTime? issueDate,
        IFormFile? file)
    {
        var professorId = GetProfessorId();
        var student = await _context.Students
            .FirstOrDefaultAsync(s => s.Id == studentId && s.ProfessorId == professorId && !s.IsDeleted);

        if (student == null)
            return NotFound("Aluno não encontrado ou acesso não autorizado.");

        if (string.IsNullOrWhiteSpace(title))
            return BadRequest("O título do certificado é obrigatório.");

        if (file == null || file.Length == 0)
            return BadRequest("É obrigatório enviar uma imagem ou documento PDF do certificado.");

        if (file.Length > MaxFileSizeBytes)
            return BadRequest("O arquivo enviado ultrapassa o limite máximo de 15 MB.");

        byte[] rawBytes;
        using (var ms = new MemoryStream())
        {
            await file.CopyToAsync(ms);
            rawBytes = ms.ToArray();
        }

        if (rawBytes.Length == 0)
            return BadRequest("O arquivo enviado está vazio.");

        var rawExt = Path.GetExtension(file.FileName)?.ToLowerInvariant() ?? string.Empty;
        var isPdf = rawExt == ".pdf" ||
                    string.Equals(file.ContentType, "application/pdf", StringComparison.OrdinalIgnoreCase) ||
                    (rawBytes.Length >= 4 && rawBytes[0] == 0x25 && rawBytes[1] == 0x50 && rawBytes[2] == 0x44 && rawBytes[3] == 0x46);

        string fileType;
        string persistentDataUri;

        if (isPdf)
        {
            fileType = "pdf";
            persistentDataUri = $"data:application/pdf;base64,{Convert.ToBase64String(rawBytes)}";
        }
        else
        {
            fileType = "image";
            byte[] finalBytes = rawBytes;
            string mimeType = rawExt switch
            {
                ".png" => "image/png",
                ".webp" => "image/webp",
                ".gif" => "image/gif",
                _ => "image/jpeg"
            };

            // Otimização inteligente mantendo alta nitidez para certificados (máx 1600px de largura/altura)
            try
            {
                using var skData = SKData.CreateCopy(rawBytes);
                using var original = SKBitmap.Decode(skData);
                if (original != null)
                {
                    const int maxDimension = 1600;
                    SKBitmap bitmapToEncode = original;
                    SKBitmap? resized = null;

                    if (original.Width > maxDimension || original.Height > maxDimension)
                    {
                        var ratio = Math.Min((double)maxDimension / original.Width, (double)maxDimension / original.Height);
                        var newW = Math.Max(1, (int)Math.Round(original.Width * ratio));
                        var newH = Math.Max(1, (int)Math.Round(original.Height * ratio));
                        resized = original.Resize(new SKImageInfo(newW, newH), new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear));
                        if (resized != null) bitmapToEncode = resized;
                    }

                    using (resized)
                    using (var img = SKImage.FromBitmap(bitmapToEncode))
                    {
                        using var encoded = img.Encode(SKEncodedImageFormat.Jpeg, 88);
                        if (encoded != null)
                        {
                            var encodedArr = encoded.ToArray();
                            // Só substitui se realmente reduziu ou redimensionou
                            if (resized != null || encodedArr.Length < rawBytes.Length)
                            {
                                finalBytes = encodedArr;
                                mimeType = "image/jpeg";
                            }
                        }
                    }
                }
            }
            catch
            {
                // Mantém os bytes originais em caso de fallback
            }

            persistentDataUri = $"data:{mimeType};base64,{Convert.ToBase64String(finalBytes)}";
        }

        var certificate = new Certificate
        {
            ProfessorId = professorId,
            StudentId = studentId,
            Title = title.Trim(),
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim(),
            FileUrl = persistentDataUri,
            FileType = fileType,
            FileName = file.FileName,
            IssueDate = issueDate ?? DateTime.UtcNow
        };

        _context.Certificates.Add(certificate);
        await _context.SaveChangesAsync();

        var dto = new CertificateDto
        {
            Id = certificate.Id,
            StudentId = certificate.StudentId,
            StudentName = student.Name,
            Title = certificate.Title,
            Description = certificate.Description,
            FileUrl = BuildFileEndpointUrl(certificate.Id),
            FileType = certificate.FileType,
            FileName = certificate.FileName,
            IssueDate = certificate.IssueDate,
            CreatedAt = certificate.CreatedAt
        };

        return Created($"/api/certificates/{certificate.Id}", dto);
    }

    [HttpDelete("certificates/{id}")]
    public async Task<ActionResult> Delete(Guid id)
    {
        var professorId = GetProfessorId();
        var cert = await _context.Certificates
            .FirstOrDefaultAsync(c => c.Id == id && c.ProfessorId == professorId && !c.IsDeleted);

        if (cert == null)
            return NotFound("Certificado não encontrado ou acesso não autorizado.");

        cert.IsDeleted = true;
        await _context.SaveChangesAsync();

        if (!string.IsNullOrEmpty(cert.FileUrl) && cert.FileUrl.Contains("/uploads/", StringComparison.OrdinalIgnoreCase))
        {
            try
            {
                _fileStorage.DeleteFile(cert.FileUrl);
            }
            catch
            {
                // Ignora falha na exclusão de arquivo físico legado
            }
        }

        return NoContent();
    }
}
