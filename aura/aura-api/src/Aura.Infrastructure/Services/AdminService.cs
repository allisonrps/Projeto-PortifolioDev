using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Aura.Application.DTOs.Admin;
using Aura.Application.DTOs.Auth;
using Aura.Application.Services;
using Aura.Domain.Entities;
using Aura.Domain.Interfaces;
using Aura.Infrastructure.Data;

namespace Aura.Infrastructure.Services;

public class AdminService : IAdminService
{
    private readonly AuraDbContext _context;
    private readonly IProfessorRepository _professorRepo;
    private readonly ISubscriptionRepository _subscriptionRepo;
    private readonly ISubjectRepository _subjectRepo;
    private readonly ILevelRepository _levelRepo;
    private readonly IConfiguration _config;
    private readonly ILogger<AdminService> _logger;

    public AdminService(
        AuraDbContext context,
        IProfessorRepository professorRepo,
        ISubscriptionRepository subscriptionRepo,
        ISubjectRepository subjectRepo,
        ILevelRepository levelRepo,
        IConfiguration config,
        ILogger<AdminService> logger)
    {
        _context = context;
        _professorRepo = professorRepo;
        _subscriptionRepo = subscriptionRepo;
        _subjectRepo = subjectRepo;
        _levelRepo = levelRepo;
        _config = config;
        _logger = logger;
    }

    private async Task<string?> ResolveGatewayKeyAsync()
    {
        var envKey = Environment.GetEnvironmentVariable("ASAAS_API_KEY")
                     ?? _config["Asaas:ApiKey"];
        if (!string.IsNullOrWhiteSpace(envKey))
            return envKey.Trim();

        try
        {
            var setting = await _context.PlatformSettings
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.Key == "ASAAS_API_KEY");
            if (!string.IsNullOrWhiteSpace(setting?.Value))
                return setting.Value.Trim();
        }
        catch
        {
            // ignore if table not ready
        }

        return null;
    }

    private static string? MaskKey(string? key)
    {
        if (string.IsNullOrWhiteSpace(key)) return null;
        var k = key.Trim();
        if (k.Length <= 18) return "••••••••";
        return $"{k[..14]}••••••••{k[^6..]}";
    }

    private async Task EnsureRequesterIsAdminAsync(Guid requesterId)
    {
        var requester = await _professorRepo.GetByIdAsync(requesterId)
            ?? throw new UnauthorizedAccessException("Usuário não encontrado.");

        if (!AuthService.IsDeveloperAdmin(requester))
        {
            throw new UnauthorizedAccessException("Acesso exclusivo do desenvolvedor da plataforma (allison_rps@hotmail.com).");
        }
    }

    private sealed class ProfessorStorageStats
    {
        public long DatabaseBytes { get; set; }
        public long MediaBytes { get; set; }
        public long ContentBytes { get; set; }
        public long DiskBytes { get; set; }
        public long TotalBytes => DatabaseBytes + DiskBytes;
    }

    private async Task<(long DatabaseTotalBytes, long SchemaTotalBytes, long UploadsDiskBytes, Dictionary<Guid, ProfessorStorageStats> ByProfessor)> MeasureStorageUsageAsync(
        List<Professor> professors)
    {
        long dbTotalBytes = 0;
        long schemaTotalBytes = 0;
        long uploadsDiskBytes = 0;
        var byProf = new Dictionary<Guid, ProfessorStorageStats>();

        try
        {
            var conn = _context.Database.GetDbConnection();
            var shouldClose = conn.State != ConnectionState.Open;
            if (shouldClose) await conn.OpenAsync();

            try
            {
                // 1. Tamanho real total do banco PostgreSQL e do schema aura (tabelas + índices + TOAST)
                await using (var cmd = conn.CreateCommand())
                {
                    cmd.CommandText = @"
                        SELECT
                            pg_database_size(current_database()) AS db_size,
                            COALESCE((
                                SELECT SUM(pg_total_relation_size(format('%I.%I', schemaname, tablename)::regclass))
                                FROM pg_tables
                                WHERE schemaname = 'aura'
                            ), 0) AS schema_size;";
                    await using var reader = await cmd.ExecuteReaderAsync();
                    if (await reader.ReadAsync())
                    {
                        dbTotalBytes = reader.IsDBNull(0) ? 0L : reader.GetInt64(0);
                        schemaTotalBytes = reader.IsDBNull(1) ? 0L : reader.GetInt64(1);
                    }
                }

                // 2. Tamanho real ocupado por cada professor somando todas as tabelas do schema aura
                await using (var cmd = conn.CreateCommand())
                {
                    cmd.CommandText = @"
                        SELECT
                            professor_id,
                            COALESCE(SUM(total_bytes), 0)::bigint AS db_bytes,
                            COALESCE(SUM(media_bytes), 0)::bigint AS media_bytes,
                            COALESCE(SUM(content_bytes), 0)::bigint AS content_bytes
                        FROM (
                            SELECT p.""Id"" AS professor_id, pg_column_size(p.*)::bigint AS total_bytes, COALESCE(octet_length(p.""PhotoUrl""), 0)::bigint AS media_bytes, 0::bigint AS content_bytes
                            FROM aura.""Professors"" p
                            UNION ALL
                            SELECT s.""ProfessorId"", pg_column_size(s.*)::bigint, COALESCE(octet_length(s.""PhotoUrl""), 0)::bigint, 0::bigint
                            FROM aura.""Students"" s
                            UNION ALL
                            SELECT sub.""ProfessorId"", pg_column_size(sub.*)::bigint, 0::bigint, 0::bigint
                            FROM aura.""Subjects"" sub
                            UNION ALL
                            SELECT sub.""ProfessorId"", pg_column_size(lv.*)::bigint, 0::bigint, 0::bigint
                            FROM aura.""Levels"" lv
                            INNER JOIN aura.""Subjects"" sub ON sub.""Id"" = lv.""SubjectId""
                            UNION ALL
                            SELECT sub.""ProfessorId"", pg_column_size(cs.*)::bigint, 0::bigint, pg_column_size(cs.*)::bigint
                            FROM aura.""ClassSheets"" cs
                            INNER JOIN aura.""Levels"" lv ON lv.""Id"" = cs.""LevelId""
                            INNER JOIN aura.""Subjects"" sub ON sub.""Id"" = lv.""SubjectId""
                            UNION ALL
                            SELECT st.""ProfessorId"", pg_column_size(css.*)::bigint, 0::bigint, 0::bigint
                            FROM aura.""ClassSheetStudents"" css
                            INNER JOIN aura.""Students"" st ON st.""Id"" = css.""StudentId""
                            UNION ALL
                            SELECT l.""ProfessorId"", pg_column_size(l.*)::bigint, 0::bigint, pg_column_size(l.*)::bigint
                            FROM aura.""Lessons"" l
                            UNION ALL
                            SELECT st.""ProfessorId"", pg_column_size(mp.*)::bigint, 0::bigint, 0::bigint
                            FROM aura.""MonthlyPayments"" mp
                            INNER JOIN aura.""Students"" st ON st.""Id"" = mp.""StudentId""
                            UNION ALL
                            SELECT mf.""ProfessorId"", pg_column_size(mf.*)::bigint, 0::bigint, 0::bigint
                            FROM aura.""ManualFinanceEntries"" mf
                            UNION ALL
                            SELECT st.""ProfessorId"", pg_column_size(ex.*)::bigint, 0::bigint, pg_column_size(ex.*)::bigint
                            FROM aura.""Exams"" ex
                            INNER JOIN aura.""Students"" st ON st.""Id"" = ex.""StudentId""
                            UNION ALL
                            SELECT st.""ProfessorId"", pg_column_size(exr.*)::bigint, 0::bigint, pg_column_size(exr.*)::bigint
                            FROM aura.""Exercises"" exr
                            INNER JOIN aura.""Students"" st ON st.""Id"" = exr.""StudentId""
                            UNION ALL
                            SELECT sc.""ProfessorId"", pg_column_size(sc.*)::bigint, 0::bigint, 0::bigint
                            FROM aura.""Schedules"" sc
                            UNION ALL
                            SELECT h.""ProfessorId"", pg_column_size(h.*)::bigint, 0::bigint, 0::bigint
                            FROM aura.""Holidays"" h
                            UNION ALL
                            SELECT sub.""ProfessorId"", pg_column_size(sub.*)::bigint, 0::bigint, 0::bigint
                            FROM aura.""Subscriptions"" sub
                            UNION ALL
                            SELECT ta.""ProfessorId"", pg_column_size(ta.*)::bigint, 0::bigint, pg_column_size(ta.*)::bigint
                            FROM aura.""TemplateActivities"" ta
                            UNION ALL
                            SELECT ta.""ProfessorId"", pg_column_size(tq.*)::bigint, 0::bigint, pg_column_size(tq.*)::bigint
                            FROM aura.""TemplateQuestions"" tq
                            INNER JOIN aura.""TemplateActivities"" ta ON ta.""Id"" = tq.""TemplateActivityId""
                            UNION ALL
                            SELECT st.""ProfessorId"", pg_column_size(sa.*)::bigint, 0::bigint, pg_column_size(sa.*)::bigint
                            FROM aura.""StudentActivities"" sa
                            INNER JOIN aura.""Students"" st ON st.""Id"" = sa.""StudentId""
                            UNION ALL
                            SELECT st.""ProfessorId"", pg_column_size(ans.*)::bigint, 0::bigint, pg_column_size(ans.*)::bigint
                            FROM aura.""StudentAnswers"" ans
                            INNER JOIN aura.""StudentActivities"" sa ON sa.""Id"" = ans.""StudentActivityId""
                            INNER JOIN aura.""Students"" st ON st.""Id"" = sa.""StudentId""
                            UNION ALL
                            SELECT c.""ProfessorId"", pg_column_size(c.*)::bigint, COALESCE(octet_length(c.""FileUrl""), 0)::bigint, 0::bigint
                            FROM aura.""Certificates"" c
                            UNION ALL
                            SELECT cm.""ProfessorId"", pg_column_size(cm.*)::bigint, 0::bigint, pg_column_size(cm.*)::bigint
                            FROM aura.""ChatMessages"" cm
                            UNION ALL
                            SELECT aa.""ProfessorId"", pg_column_size(aa.*)::bigint, COALESCE(octet_length(aa.""Data""), 0)::bigint, 0::bigint
                            FROM aura.""AudioAssets"" aa
                        ) t
                        GROUP BY professor_id;";

                    await using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        var profId = reader.GetGuid(0);
                        byProf[profId] = new ProfessorStorageStats
                        {
                            DatabaseBytes = reader.IsDBNull(1) ? 0L : reader.GetInt64(1),
                            MediaBytes = reader.IsDBNull(2) ? 0L : reader.GetInt64(2),
                            ContentBytes = reader.IsDBNull(3) ? 0L : reader.GetInt64(3)
                        };
                    }
                }
            }
            finally
            {
                if (shouldClose) await conn.CloseAsync();
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Falha ao medir espaço do banco PostgreSQL no Painel Administrativo.");
        }

        // 3. Medição de arquivos físicos em disco (wwwroot/uploads)
        try
        {
            var wwwrootPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
            var uploadsRoot = Path.Combine(wwwrootPath, "uploads");
            if (Directory.Exists(uploadsRoot))
            {
                foreach (var filePath in Directory.EnumerateFiles(uploadsRoot, "*", SearchOption.AllDirectories))
                {
                    try { uploadsDiskBytes += new FileInfo(filePath).Length; } catch { }
                }

                long ResolveLocalFileSize(string? url)
                {
                    if (string.IsNullOrWhiteSpace(url) || !url.Contains("/uploads/", StringComparison.OrdinalIgnoreCase))
                        return 0L;
                    var cleanRel = url.Split('?')[0].TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                    var fullPath = Path.Combine(wwwrootPath, cleanRel);
                    if (File.Exists(fullPath))
                    {
                        try { return new FileInfo(fullPath).Length; } catch { }
                    }
                    return 0L;
                }

                void AddDiskBytes(Guid profId, long bytes)
                {
                    if (bytes <= 0) return;
                    if (!byProf.TryGetValue(profId, out var stat))
                    {
                        stat = new ProfessorStorageStats();
                        byProf[profId] = stat;
                    }
                    stat.DiskBytes += bytes;
                    stat.MediaBytes += bytes;
                }

                foreach (var prof in professors)
                    AddDiskBytes(prof.Id, ResolveLocalFileSize(prof.PhotoUrl));

                var studentPhotos = await _context.Students
                    .IgnoreQueryFilters()
                    .Where(s => s.PhotoUrl != null && s.PhotoUrl.Contains("/uploads/"))
                    .Select(s => new { s.ProfessorId, s.PhotoUrl })
                    .ToListAsync();
                foreach (var sp in studentPhotos)
                    AddDiskBytes(sp.ProfessorId, ResolveLocalFileSize(sp.PhotoUrl));

                var certFiles = await _context.Certificates
                    .IgnoreQueryFilters()
                    .Where(c => c.FileUrl != null && c.FileUrl.Contains("/uploads/"))
                    .Select(c => new { c.ProfessorId, c.FileUrl })
                    .ToListAsync();
                foreach (var cf in certFiles)
                    AddDiskBytes(cf.ProfessorId, ResolveLocalFileSize(cf.FileUrl));
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Falha ao medir espaço de arquivos em disco no Painel Administrativo.");
        }

        return (dbTotalBytes, schemaTotalBytes, uploadsDiskBytes, byProf);
    }

    public async Task<AdminDashboardDto> GetAdminDashboardAsync(Guid requesterProfessorId)
    {
        await EnsureRequesterIsAdminAsync(requesterProfessorId);

        var professors = await _context.Professors
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();

        var studentStatsByProf = await _context.Students
            .GroupBy(s => s.ProfessorId)
            .Select(g => new
            {
                ProfessorId = g.Key,
                Total = g.Count(),
                Active = g.Count(s => s.IsActive)
            })
            .ToDictionaryAsync(x => x.ProfessorId);

        var lessonCountsByProf = await _context.Lessons
            .GroupBy(l => l.ProfessorId)
            .Select(g => new { ProfessorId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.ProfessorId, x => x.Count);

        var activityCountsByProf = await _context.TemplateActivities
            .GroupBy(a => a.ProfessorId)
            .Select(g => new { ProfessorId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.ProfessorId, x => x.Count);

        var subscriptions = await _context.Subscriptions
            .Include(s => s.Professor)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync();

        var paidSumsByProf = subscriptions
            .Where(s => s.Status == "active")
            .GroupBy(s => s.ProfessorId)
            .ToDictionary(g => g.Key, g => g.Sum(s => s.Price));

        var storageReport = await MeasureStorageUsageAsync(professors);

        var profItems = new List<AdminProfessorItemDto>(professors.Count);
        int activeSubscribers = 0;
        int monthlySubscribers = 0;
        int annualSubscribers = 0;
        int lifetimeSubscribers = 0;
        int trialProfessors = 0;
        int expiredOrBlocked = 0;

        foreach (var prof in professors)
        {
            var enriched = AuthService.EnrichProfessorDto(prof, new ProfessorResponseDto
            {
                Id = prof.Id,
                Name = prof.Name,
                Email = prof.Email,
                Phone = prof.Phone,
                CpfCnpj = prof.CpfCnpj,
                PlanType = prof.PlanType,
                SubscriptionStatus = prof.SubscriptionStatus,
                TrialEndsAt = prof.TrialEndsAt,
                SubscriptionExpiresAt = prof.SubscriptionExpiresAt,
                IsAdmin = prof.IsAdmin
            });

            if (enriched.SubscriptionStatus == "active")
            {
                activeSubscribers++;
                if (enriched.PlanType == "annual") annualSubscribers++;
                else if (enriched.PlanType == "lifetime") lifetimeSubscribers++;
                else monthlySubscribers++;
            }
            else if (enriched.SubscriptionStatus == "trial")
            {
                trialProfessors++;
            }
            else
            {
                expiredOrBlocked++;
            }

            studentStatsByProf.TryGetValue(prof.Id, out var stStat);
            lessonCountsByProf.TryGetValue(prof.Id, out var lCount);
            activityCountsByProf.TryGetValue(prof.Id, out var aCount);
            paidSumsByProf.TryGetValue(prof.Id, out var totalPaid);
            storageReport.ByProfessor.TryGetValue(prof.Id, out var profStorage);

            profItems.Add(new AdminProfessorItemDto
            {
                Id = prof.Id,
                Name = prof.Name,
                Email = prof.Email,
                Phone = prof.Phone,
                CpfCnpj = prof.CpfCnpj,
                IsAdmin = enriched.IsAdmin,
                PlanType = enriched.PlanType,
                SubscriptionStatus = enriched.SubscriptionStatus,
                TrialEndsAt = enriched.TrialEndsAt,
                SubscriptionExpiresAt = enriched.SubscriptionExpiresAt,
                DaysRemaining = enriched.DaysRemaining,
                IsWriteAllowed = enriched.IsWriteAllowed,
                StudentsCount = stStat?.Total ?? 0,
                ActiveStudentsCount = stStat?.Active ?? 0,
                LessonsCount = lCount,
                ActivitiesCount = aCount,
                TotalPaidAmount = totalPaid,
                StorageTotalBytes = profStorage?.TotalBytes ?? 0,
                StorageDatabaseBytes = profStorage?.DatabaseBytes ?? 0,
                StorageMediaBytes = profStorage?.MediaBytes ?? 0,
                StorageContentBytes = profStorage?.ContentBytes ?? 0,
                CreatedAt = prof.CreatedAt
            });
        }

        var mrr = Math.Round((monthlySubscribers * SubscriptionService.MonthlyPlanPrice) + (annualSubscribers * (SubscriptionService.AnnualPlanPrice / 12m)), 2);
        var arr = Math.Round(mrr * 12m, 2);
        var totalRevenue = subscriptions.Where(s => s.Status == "active").Sum(s => s.Price);
        var gatewayKey = await ResolveGatewayKeyAsync();
        var gatewayConfigured = !string.IsNullOrEmpty(gatewayKey);
        var gatewayEnv = !gatewayConfigured
            ? "none"
            : gatewayKey!.Contains("hmlg", StringComparison.OrdinalIgnoreCase)
                ? "sandbox"
                : "production";

        return new AdminDashboardDto
        {
            TotalProfessors = professors.Count,
            ActiveSubscribersCount = activeSubscribers,
            MonthlySubscribersCount = monthlySubscribers,
            AnnualSubscribersCount = annualSubscribers,
            LifetimeSubscribersCount = lifetimeSubscribers,
            TrialProfessorsCount = trialProfessors,
            ExpiredOrBlockedCount = expiredOrBlocked,
            Mrr = mrr,
            Arr = arr,
            TotalPlatformRevenue = totalRevenue,
            TotalPlatformStudents = studentStatsByProf.Values.Sum(v => v.Total),
            TotalPlatformLessons = lessonCountsByProf.Values.Sum(),
            TotalPlatformActivities = activityCountsByProf.Values.Sum(),
            DatabaseTotalSizeBytes = storageReport.DatabaseTotalBytes,
            SchemaTotalSizeBytes = storageReport.SchemaTotalBytes,
            UploadsDiskSizeBytes = storageReport.UploadsDiskBytes,
            TotalProfessorsStorageBytes = storageReport.ByProfessor.Values.Sum(v => v.TotalBytes),
            GatewayConfigured = gatewayConfigured,
            GatewayEnvironment = gatewayEnv,
            MaskedGatewayKey = MaskKey(gatewayKey),
            Professors = profItems,
            RecentSubscriptions = subscriptions.Take(100).Select(s => new AdminSubscriptionItemDto
            {
                Id = s.Id,
                ProfessorId = s.ProfessorId,
                ProfessorName = s.Professor?.Name ?? "Professor",
                ProfessorEmail = s.Professor?.Email ?? string.Empty,
                PlanType = s.PlanType,
                Price = s.Price,
                Status = s.Status,
                BillingType = s.BillingType,
                StartDate = s.StartDate,
                EndDate = s.EndDate,
                PaymentGatewayId = s.PaymentGatewayId,
                InvoiceUrl = s.InvoiceUrl,
                CreatedAt = s.CreatedAt
            }).ToList()
        };
    }

    public async Task<AdminDashboardDto> UpdateProfessorLicenseAsync(Guid requesterProfessorId, Guid targetProfessorId, AdminUpdateLicenseDto dto)
    {
        await EnsureRequesterIsAdminAsync(requesterProfessorId);

        var target = await _professorRepo.GetByIdAsync(targetProfessorId)
            ?? throw new KeyNotFoundException("Professor não encontrado.");

        var now = DateTime.UtcNow;
        var action = (dto.Action ?? string.Empty).ToLowerInvariant();

        switch (action)
        {
            case "activate_monthly":
            {
                var baseDate = target.SubscriptionExpiresAt.HasValue && target.SubscriptionExpiresAt.Value > now
                    ? target.SubscriptionExpiresAt.Value
                    : now;
                var endDate = baseDate.AddDays(30);
                target.PlanType = "monthly";
                target.SubscriptionStatus = "active";
                target.SubscriptionExpiresAt = endDate;

                if (dto.RecordRevenue)
                {
                    await _subscriptionRepo.AddAsync(new Subscription
                    {
                        ProfessorId = target.Id,
                        PlanType = "monthly",
                        Price = SubscriptionService.MonthlyPlanPrice,
                        Status = "active",
                        BillingType = "MANUAL_ADMIN",
                        StartDate = now,
                        EndDate = endDate,
                        PaymentGatewayId = $"admin_monthly_{Guid.NewGuid():N}"
                    });
                }
                break;
            }
            case "activate_annual":
            {
                var baseDate = target.SubscriptionExpiresAt.HasValue && target.SubscriptionExpiresAt.Value > now
                    ? target.SubscriptionExpiresAt.Value
                    : now;
                var endDate = baseDate.AddDays(365);
                target.PlanType = "annual";
                target.SubscriptionStatus = "active";
                target.SubscriptionExpiresAt = endDate;

                if (dto.RecordRevenue)
                {
                    await _subscriptionRepo.AddAsync(new Subscription
                    {
                        ProfessorId = target.Id,
                        PlanType = "annual",
                        Price = SubscriptionService.AnnualPlanPrice,
                        Status = "active",
                        BillingType = "MANUAL_ADMIN",
                        StartDate = now,
                        EndDate = endDate,
                        PaymentGatewayId = $"admin_annual_{Guid.NewGuid():N}"
                    });
                }
                break;
            }
            case "activate_lifetime":
            {
                var endDate = now.AddYears(50);
                target.PlanType = "lifetime";
                target.SubscriptionStatus = "active";
                target.SubscriptionExpiresAt = endDate;
                break;
            }
            case "extend_trial":
            {
                var days = dto.CustomDays.HasValue && dto.CustomDays.Value > 0 ? dto.CustomDays.Value : 14;
                var baseTrial = target.TrialEndsAt.HasValue && target.TrialEndsAt.Value > now
                    ? target.TrialEndsAt.Value
                    : now;
                target.PlanType = "trial";
                target.SubscriptionStatus = "trial";
                target.TrialEndsAt = baseTrial.AddDays(days);
                target.SubscriptionExpiresAt = null;
                break;
            }
            case "block":
            {
                if (AuthService.IsDeveloperAdmin(target))
                    throw new ArgumentException("A conta exclusiva do desenvolvedor não pode ser bloqueada.");

                target.SubscriptionStatus = "blocked";
                target.SubscriptionExpiresAt = now.AddDays(-1);
                target.TrialEndsAt = now.AddDays(-1);
                break;
            }
            default:
                throw new ArgumentException("Ação administrativa inválida.");
        }

        await _professorRepo.UpdateAsync(target);
        _logger.LogInformation("Admin {AdminId} executou '{Action}' para o professor {TargetId} ({Email})", requesterProfessorId, action, target.Id, target.Email);

        return await GetAdminDashboardAsync(requesterProfessorId);
    }

    public async Task<AdminDashboardDto> PreActivateOrAssignEmailAsync(Guid requesterProfessorId, AdminPreActivateEmailDto dto)
    {
        await EnsureRequesterIsAdminAsync(requesterProfessorId);

        var normalizedEmail = dto.Email.Trim().ToLowerInvariant();
        var planType = (dto.PlanType ?? "annual").ToLowerInvariant();
        var now = DateTime.UtcNow;

        var professor = await _professorRepo.GetByEmailAsync(normalizedEmail);
        var isNewProfessor = false;

        if (professor == null)
        {
            isNewProfessor = true;
            var pwd = string.IsNullOrWhiteSpace(dto.InitialPassword) ? "Aura@123" : dto.InitialPassword.Trim();
            professor = new Professor
            {
                Name = string.IsNullOrWhiteSpace(dto.Name) ? normalizedEmail.Split('@')[0] : dto.Name.Trim(),
                Email = normalizedEmail,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(pwd),
                TrialEndsAt = now.AddDays(14)
            };
            await _professorRepo.AddAsync(professor);

            var defaultSubject = new Subject { ProfessorId = professor.Id, Name = "Geral" };
            await _subjectRepo.AddAsync(defaultSubject);
            await _levelRepo.AddAsync(new Level { SubjectId = defaultSubject.Id, Name = "Geral" });
        }
        else if (!string.IsNullOrWhiteSpace(dto.Name))
        {
            professor.Name = dto.Name.Trim();
        }

        if (planType == "lifetime")
        {
            professor.PlanType = "lifetime";
            professor.SubscriptionStatus = "active";
            professor.SubscriptionExpiresAt = now.AddYears(50);
        }
        else if (planType == "monthly")
        {
            var endDate = now.AddDays(30);
            professor.PlanType = "monthly";
            professor.SubscriptionStatus = "active";
            professor.SubscriptionExpiresAt = endDate;
            await _subscriptionRepo.AddAsync(new Subscription
            {
                ProfessorId = professor.Id,
                PlanType = "monthly",
                Price = SubscriptionService.MonthlyPlanPrice,
                Status = "active",
                BillingType = "MANUAL_ADMIN",
                StartDate = now,
                EndDate = endDate,
                PaymentGatewayId = $"admin_pre_{Guid.NewGuid():N}"
            });
        }
        else
        {
            var endDate = now.AddDays(365);
            professor.PlanType = "annual";
            professor.SubscriptionStatus = "active";
            professor.SubscriptionExpiresAt = endDate;
            await _subscriptionRepo.AddAsync(new Subscription
            {
                ProfessorId = professor.Id,
                PlanType = "annual",
                Price = SubscriptionService.AnnualPlanPrice,
                Status = "active",
                BillingType = "MANUAL_ADMIN",
                StartDate = now,
                EndDate = endDate,
                PaymentGatewayId = $"admin_pre_{Guid.NewGuid():N}"
            });
        }

        await _professorRepo.UpdateAsync(professor);
        _logger.LogInformation("Admin {AdminId} ativou licença '{PlanType}' para {Email} (Novo cadastro: {IsNew})",
            requesterProfessorId, planType, normalizedEmail, isNewProfessor);

        return await GetAdminDashboardAsync(requesterProfessorId);
    }

    public async Task<AdminDashboardDto> UpdateGatewayConfigAsync(Guid requesterProfessorId, AdminGatewayConfigDto dto)
    {
        await EnsureRequesterIsAdminAsync(requesterProfessorId);

        var trimmed = (dto.ApiKey ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(trimmed))
            throw new ArgumentException("Informe uma chave de API do Asaas válida.");

        var existing = await _context.PlatformSettings.FirstOrDefaultAsync(s => s.Key == "ASAAS_API_KEY");
        if (existing == null)
        {
            _context.PlatformSettings.Add(new PlatformSetting
            {
                Key = "ASAAS_API_KEY",
                Value = trimmed,
                UpdatedAt = DateTime.UtcNow
            });
        }
        else
        {
            existing.Value = trimmed;
            existing.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        Environment.SetEnvironmentVariable("ASAAS_API_KEY", trimmed);
        _logger.LogInformation("Admin {AdminId} atualizou a chave do gateway Asaas no cofre seguro.", requesterProfessorId);

        return await GetAdminDashboardAsync(requesterProfessorId);
    }
}
