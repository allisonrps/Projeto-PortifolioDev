using Microsoft.EntityFrameworkCore;
using Aura.Domain.Entities;

namespace Aura.Infrastructure.Data;

public class AuraDbContext : DbContext
{
    public AuraDbContext(DbContextOptions<AuraDbContext> options) : base(options) { }

    public DbSet<Professor> Professors => Set<Professor>();
    public DbSet<Student> Students => Set<Student>();
    public DbSet<Subject> Subjects => Set<Subject>();
    public DbSet<Level> Levels => Set<Level>();
    public DbSet<Lesson> Lessons => Set<Lesson>();
    public DbSet<MonthlyPayment> MonthlyPayments => Set<MonthlyPayment>();
    public DbSet<Exam> Exams => Set<Exam>();
    public DbSet<Exercise> Exercises => Set<Exercise>();
    public DbSet<Schedule> Schedules => Set<Schedule>();
    public DbSet<Holiday> Holidays => Set<Holiday>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<TemplateActivity> TemplateActivities => Set<TemplateActivity>();
    public DbSet<TemplateQuestion> TemplateQuestions => Set<TemplateQuestion>();
    public DbSet<StudentActivity> StudentActivities => Set<StudentActivity>();
    public DbSet<StudentAnswer> StudentAnswers => Set<StudentAnswer>();
    public DbSet<ClassSheet> ClassSheets => Set<ClassSheet>();
    public DbSet<ClassSheetStudent> ClassSheetStudents => Set<ClassSheetStudent>();
    public DbSet<ManualFinanceEntry> ManualFinanceEntries => Set<ManualFinanceEntry>();
    public DbSet<PlatformSetting> PlatformSettings => Set<PlatformSetting>();
    public DbSet<Certificate> Certificates => Set<Certificate>();
    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();
    public DbSet<ClassGroup> ClassGroups => Set<ClassGroup>();
    public DbSet<ClassGroupStudent> ClassGroupStudents => Set<ClassGroupStudent>();
    public DbSet<StudentLevelHistory> StudentLevelHistories => Set<StudentLevelHistory>();
    public DbSet<AudioAsset> AudioAssets => Set<AudioAsset>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Define schema aura to isolate from public schema
        modelBuilder.HasDefaultSchema("aura");

        // Global query filter for soft delete
        modelBuilder.Entity<Professor>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Student>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Subject>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Level>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Lesson>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<MonthlyPayment>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Exam>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Exercise>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Schedule>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Holiday>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Subscription>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<TemplateActivity>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<TemplateQuestion>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<StudentActivity>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<StudentAnswer>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<ClassSheet>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<ManualFinanceEntry>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<Certificate>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<ChatMessage>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<ClassGroup>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<StudentLevelHistory>().HasQueryFilter(e => !e.IsDeleted);
        modelBuilder.Entity<AudioAsset>().HasQueryFilter(e => !e.IsDeleted);

        // Professor
        modelBuilder.Entity<Professor>(e =>
        {
            e.HasIndex(p => p.Email).IsUnique();
            e.Property(p => p.Email).HasMaxLength(256).IsRequired();
            e.Property(p => p.PasswordHash).IsRequired();
            e.Property(p => p.Name).HasMaxLength(200).IsRequired();
            e.Property(p => p.CpfCnpj).HasMaxLength(25);
            e.Property(p => p.Theme).HasMaxLength(10).HasDefaultValue("dark");
            e.Property(p => p.PrimaryColor).HasMaxLength(20).HasDefaultValue("#7C3AED");
            e.Property(p => p.SecondaryColor).HasMaxLength(20).HasDefaultValue("#06B6D4");
            e.Property(p => p.PlanType).HasMaxLength(20).HasDefaultValue("trial");
            e.Property(p => p.SubscriptionStatus).HasMaxLength(20).HasDefaultValue("trial");
            e.Property(p => p.AsaasCustomerId).HasMaxLength(100);
            e.Property(p => p.VisualTheme).HasMaxLength(50).HasDefaultValue("classic");
        });

        // Subject
        modelBuilder.Entity<Subject>(e =>
        {
            e.Property(s => s.Name).HasMaxLength(200).IsRequired();
            e.HasIndex(s => new { s.ProfessorId, s.IsDeleted });
            e.HasOne(s => s.Professor).WithMany(p => p.Subjects).HasForeignKey(s => s.ProfessorId).OnDelete(DeleteBehavior.Cascade);
        });

        // Level
        modelBuilder.Entity<Level>(e =>
        {
            e.Property(l => l.Name).HasMaxLength(200).IsRequired();
            e.HasIndex(l => new { l.SubjectId, l.IsDeleted });
            e.HasOne(l => l.Subject).WithMany(s => s.Levels).HasForeignKey(l => l.SubjectId).OnDelete(DeleteBehavior.Cascade);
        });

        // ClassSheet
        modelBuilder.Entity<ClassSheet>(e =>
        {
            e.Property(cs => cs.Title).HasMaxLength(200).IsRequired();
            e.Property(cs => cs.Content).IsRequired();
            e.HasIndex(cs => new { cs.LevelId, cs.IsDeleted });
            e.HasOne(cs => cs.Level).WithMany(l => l.ClassSheets).HasForeignKey(cs => cs.LevelId).OnDelete(DeleteBehavior.Cascade);
        });

        // ClassSheetStudent
        modelBuilder.Entity<ClassSheetStudent>(e =>
        {
            e.HasKey(cs => new { cs.StudentId, cs.ClassSheetId });
            e.HasIndex(cs => cs.ClassSheetId);
            e.HasOne(cs => cs.Student)
                .WithMany(s => s.ClassSheetStudents)
                .HasForeignKey(cs => cs.StudentId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(cs => cs.ClassSheet)
                .WithMany()
                .HasForeignKey(cs => cs.ClassSheetId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Student
        modelBuilder.Entity<Student>(e =>
        {
            e.Property(s => s.Name).HasMaxLength(200).IsRequired();
            e.Property(s => s.Observation).HasMaxLength(1000);
            e.Property(s => s.Phone).HasMaxLength(30);
            e.Property(s => s.MonthlyPrice).HasPrecision(18, 2).HasDefaultValue(0m);
            e.Property(s => s.IsActive).HasDefaultValue(true);
            e.HasIndex(s => new { s.ProfessorId, s.IsDeleted, s.IsActive });
            e.HasOne(s => s.Professor).WithMany(p => p.Students).HasForeignKey(s => s.ProfessorId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(s => s.Subject).WithMany(s => s.Students).HasForeignKey(s => s.SubjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(s => s.Level).WithMany(l => l.Students).HasForeignKey(s => s.LevelId).OnDelete(DeleteBehavior.Restrict);
        });

        // Lesson
        modelBuilder.Entity<Lesson>(e =>
        {
            e.Property(l => l.Status).HasMaxLength(20).HasDefaultValue("scheduled");
            e.Property(l => l.Title).HasMaxLength(200);
            e.HasIndex(l => new { l.ProfessorId, l.IsDeleted, l.ScheduledAt, l.Status });
            e.HasIndex(l => new { l.StudentId, l.IsDeleted, l.ScheduledAt });
            e.HasOne(l => l.Student).WithMany(s => s.Lessons).HasForeignKey(l => l.StudentId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(l => l.Professor).WithMany(p => p.Lessons).HasForeignKey(l => l.ProfessorId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(l => l.ClassGroup).WithMany().HasForeignKey(l => l.ClassGroupId).OnDelete(DeleteBehavior.SetNull);
            e.HasIndex(l => new { l.ClassGroupId, l.IsDeleted, l.ScheduledAt });
            e.HasIndex(l => l.GroupLessonId);
        });

        // MonthlyPayment
        modelBuilder.Entity<MonthlyPayment>(e =>
        {
            e.Property(p => p.Amount).HasPrecision(18, 2);
            e.HasIndex(p => new { p.StudentId, p.IsDeleted, p.Year, p.Month, p.IsPaid });
            e.HasOne(p => p.Student).WithMany(s => s.MonthlyPayments).HasForeignKey(p => p.StudentId).OnDelete(DeleteBehavior.Cascade);
        });

        // ManualFinanceEntry
        modelBuilder.Entity<ManualFinanceEntry>(e =>
        {
            e.Property(m => m.Amount).HasPrecision(18, 2);
            e.Property(m => m.Description).HasMaxLength(500).IsRequired();
            e.HasIndex(m => new { m.ProfessorId, m.IsDeleted, m.Year, m.Month });
            e.HasOne(m => m.Professor).WithMany().HasForeignKey(m => m.ProfessorId).OnDelete(DeleteBehavior.Cascade);
        });

        // Exam
        modelBuilder.Entity<Exam>(e =>
        {
            e.Property(ex => ex.Title).HasMaxLength(200).IsRequired();
            e.Property(ex => ex.Grade).HasPrecision(5, 2);
            e.Property(ex => ex.MaxGrade).HasPrecision(5, 2).HasDefaultValue(10m);
            e.HasIndex(ex => new { ex.StudentId, ex.IsDeleted, ex.ScheduledAt });
            e.HasOne(ex => ex.Student).WithMany(s => s.Exams).HasForeignKey(ex => ex.StudentId).OnDelete(DeleteBehavior.Cascade);
        });

        // Exercise
        modelBuilder.Entity<Exercise>(e =>
        {
            e.Property(ex => ex.Title).HasMaxLength(200).IsRequired();
            e.Property(ex => ex.Grade).HasPrecision(5, 2);
            e.Property(ex => ex.MaxGrade).HasPrecision(5, 2).HasDefaultValue(10m);
            e.HasIndex(ex => new { ex.StudentId, ex.IsDeleted, ex.ScheduledAt });
            e.HasOne(ex => ex.Student).WithMany(s => s.Exercises).HasForeignKey(ex => ex.StudentId).OnDelete(DeleteBehavior.Cascade);
        });

        // Schedule
        modelBuilder.Entity<Schedule>(e =>
        {
            e.Property(s => s.Frequency).HasMaxLength(20).HasDefaultValue("weekly");
            e.HasIndex(s => new { s.ProfessorId, s.IsDeleted, s.DayOfWeek, s.IsRecurring });
            e.HasIndex(s => new { s.StudentId, s.IsDeleted });
            e.HasOne(s => s.Professor).WithMany(p => p.Schedules).HasForeignKey(s => s.ProfessorId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(s => s.Student).WithMany().HasForeignKey(s => s.StudentId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(s => s.ClassGroup).WithMany().HasForeignKey(s => s.ClassGroupId).OnDelete(DeleteBehavior.SetNull);
            e.HasIndex(s => new { s.ClassGroupId, s.IsDeleted });
            e.HasIndex(s => s.GroupScheduleId);
        });

        // Holiday
        modelBuilder.Entity<Holiday>(e =>
        {
            e.Property(h => h.Name).HasMaxLength(200).IsRequired();
            e.HasIndex(h => new { h.ProfessorId, h.IsDeleted, h.Date });
            e.HasOne(h => h.Professor).WithMany(p => p.Holidays).HasForeignKey(h => h.ProfessorId).OnDelete(DeleteBehavior.Cascade);
        });

        // Subscription
        modelBuilder.Entity<Subscription>(e =>
        {
            e.Property(s => s.PlanType).HasMaxLength(20).IsRequired();
            e.Property(s => s.Price).HasPrecision(18, 2);
            e.Property(s => s.Status).HasMaxLength(20).HasDefaultValue("pending");
            e.Property(s => s.BillingType).HasMaxLength(30).HasDefaultValue("UNDEFINED");
            e.Property(s => s.PaymentGatewayId).HasMaxLength(120);
            e.Property(s => s.InvoiceUrl).HasMaxLength(500);
            e.HasIndex(s => new { s.ProfessorId, s.Status });
            e.HasIndex(s => s.PaymentGatewayId);
            e.HasOne(s => s.Professor).WithMany(p => p.Subscriptions).HasForeignKey(s => s.ProfessorId).OnDelete(DeleteBehavior.Cascade);
        });

        // TemplateActivity
        modelBuilder.Entity<TemplateActivity>(e =>
        {
            e.Property(ta => ta.Title).HasMaxLength(200).IsRequired();
            e.Property(ta => ta.Type).HasMaxLength(20).HasDefaultValue("exercise");
            e.Property(ta => ta.MaxGrade).HasPrecision(5, 2).HasDefaultValue(10m);
            e.HasIndex(ta => new { ta.ProfessorId, ta.IsDeleted, ta.CreatedAt });
            e.HasOne(ta => ta.Professor).WithMany().HasForeignKey(ta => ta.ProfessorId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(ta => ta.Subject).WithMany().HasForeignKey(ta => ta.SubjectId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(ta => ta.Level).WithMany().HasForeignKey(ta => ta.LevelId).OnDelete(DeleteBehavior.Cascade);
        });

        // TemplateQuestion
        modelBuilder.Entity<TemplateQuestion>(e =>
        {
            e.Property(q => q.QuestionText).IsRequired();
            e.Property(q => q.OptionA).IsRequired(false);
            e.Property(q => q.OptionB).IsRequired(false);
            e.Property(q => q.OptionC).IsRequired(false);
            e.Property(q => q.OptionD).IsRequired(false);
            e.Property(q => q.CorrectOption).IsRequired(false);
            e.HasIndex(q => new { q.TemplateActivityId, q.IsDeleted });
            e.HasOne(q => q.TemplateActivity).WithMany(ta => ta.Questions).HasForeignKey(q => q.TemplateActivityId).OnDelete(DeleteBehavior.Cascade);
        });

        // StudentActivity
        modelBuilder.Entity<StudentActivity>(e =>
        {
            e.Property(sa => sa.Status).HasMaxLength(20).HasDefaultValue("pending");
            e.Property(sa => sa.Grade).HasPrecision(5, 2);
            e.Property(sa => sa.MaxGrade).HasPrecision(5, 2).HasDefaultValue(10);
            e.HasIndex(sa => new { sa.StudentId, sa.IsDeleted, sa.Status, sa.ScheduledAt });
            e.HasIndex(sa => new { sa.Status, sa.IsDeleted, sa.CompletedAt });
            e.HasOne(sa => sa.Student).WithMany().HasForeignKey(sa => sa.StudentId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(sa => sa.TemplateActivity).WithMany().HasForeignKey(sa => sa.TemplateActivityId).OnDelete(DeleteBehavior.Cascade);
        });

        // StudentAnswer
        modelBuilder.Entity<StudentAnswer>(e =>
        {
            e.Property(a => a.QuestionText).IsRequired();
            e.Property(a => a.OptionA).IsRequired(false);
            e.Property(a => a.OptionB).IsRequired(false);
            e.Property(a => a.OptionC).IsRequired(false);
            e.Property(a => a.OptionD).IsRequired(false);
            e.Property(a => a.CorrectOption).IsRequired(false);
            e.HasIndex(a => new { a.StudentActivityId, a.IsDeleted });
            e.HasOne(a => a.StudentActivity).WithMany(sa => sa.Answers).HasForeignKey(a => a.StudentActivityId).OnDelete(DeleteBehavior.Cascade);
        });

        // Certificate
        modelBuilder.Entity<Certificate>(e =>
        {
            e.Property(c => c.Title).HasMaxLength(200).IsRequired();
            e.Property(c => c.FileUrl).IsRequired();
            e.HasIndex(c => new { c.StudentId, c.IsDeleted });
            e.HasIndex(c => new { c.ProfessorId, c.IsDeleted });
            e.HasOne(c => c.Student).WithMany(s => s.Certificates).HasForeignKey(c => c.StudentId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(c => c.Professor).WithMany().HasForeignKey(c => c.ProfessorId).OnDelete(DeleteBehavior.Restrict);
        });

        // PlatformSetting
        modelBuilder.Entity<PlatformSetting>(e =>
        {
            e.HasKey(ps => ps.Key);
            e.Property(ps => ps.Key).HasMaxLength(100).IsRequired();
            e.Property(ps => ps.Value).IsRequired();
        });

        // ClassGroup (Turmas)
        modelBuilder.Entity<ClassGroup>(e =>
        {
            e.Property(cg => cg.Name).HasMaxLength(200).IsRequired();
            e.Property(cg => cg.Description).HasMaxLength(1000);
            e.HasIndex(cg => new { cg.ProfessorId, cg.IsDeleted, cg.IsActive });
            e.HasOne(cg => cg.Professor).WithMany().HasForeignKey(cg => cg.ProfessorId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(cg => cg.Subject).WithMany().HasForeignKey(cg => cg.SubjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(cg => cg.Level).WithMany().HasForeignKey(cg => cg.LevelId).OnDelete(DeleteBehavior.Restrict);
        });

        // ClassGroupStudent (N:N Turma <-> Aluno)
        modelBuilder.Entity<ClassGroupStudent>(e =>
        {
            e.HasKey(cgs => new { cgs.ClassGroupId, cgs.StudentId });
            e.HasIndex(cgs => cgs.StudentId);
            e.HasOne(cgs => cgs.ClassGroup).WithMany(cg => cg.Members).HasForeignKey(cgs => cgs.ClassGroupId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(cgs => cgs.Student).WithMany().HasForeignKey(cgs => cgs.StudentId).OnDelete(DeleteBehavior.Cascade);
        });

        // StudentLevelHistory (Histórico de Níveis do Aluno)
        modelBuilder.Entity<StudentLevelHistory>(e =>
        {
            e.Property(h => h.SubjectName).HasMaxLength(200).IsRequired();
            e.Property(h => h.LevelName).HasMaxLength(200).IsRequired();
            e.Property(h => h.Notes).HasMaxLength(1000);
            e.HasIndex(h => new { h.StudentId, h.IsDeleted, h.StartedAt });
            e.HasOne(h => h.Student).WithMany().HasForeignKey(h => h.StudentId).OnDelete(DeleteBehavior.Cascade);
        });

        // AudioAsset (Áudios comprimidos sob demanda para Fichas, Provas e Respostas)
        modelBuilder.Entity<AudioAsset>(e =>
        {
            e.Property(a => a.ContextType).HasMaxLength(30).IsRequired();
            e.Property(a => a.ContentType).HasMaxLength(80).IsRequired();
            e.Property(a => a.FileName).HasMaxLength(255);
            e.Property(a => a.Data).IsRequired();
            e.HasIndex(a => new { a.ProfessorId, a.IsDeleted });
            e.HasIndex(a => a.StudentActivityId);
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = DateTime.UtcNow;
            }
        }
        return base.SaveChangesAsync(cancellationToken);
    }
}
