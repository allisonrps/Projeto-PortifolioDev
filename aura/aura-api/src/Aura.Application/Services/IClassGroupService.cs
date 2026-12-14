using Aura.Application.DTOs.Classes;

namespace Aura.Application.Services;

public interface IClassGroupService
{
    Task<List<ClassGroupResponseDto>> GetByProfessorIdAsync(Guid professorId);
    Task<ClassGroupDetailDto> GetDetailAsync(Guid id, Guid professorId);
    Task<ClassGroupResponseDto> CreateAsync(Guid professorId, CreateClassGroupDto dto);
    Task<ClassGroupResponseDto> UpdateAsync(Guid id, Guid professorId, UpdateClassGroupDto dto);
    Task DeleteAsync(Guid id, Guid professorId);

    // Members
    Task<ClassGroupDetailDto> AddMembersAsync(Guid id, Guid professorId, AddClassGroupMembersDto dto);
    Task RemoveMemberAsync(Guid id, Guid studentId, Guid professorId);

    // Lessons (shared notes/time, individual attendance)
    Task<ClassGroupLessonDto> CreateLessonAsync(Guid id, Guid professorId, CreateClassGroupLessonDto dto);
    Task<ClassGroupLessonDto> UpdateLessonAsync(Guid id, Guid groupLessonId, Guid professorId, UpdateClassGroupLessonDto dto);
    Task DeleteLessonAsync(Guid id, Guid groupLessonId, Guid professorId);

    // Schedules (replicated equally)
    Task<ClassGroupScheduleDto> CreateScheduleAsync(Guid id, Guid professorId, CreateClassGroupScheduleDto dto);
    Task<ClassGroupScheduleDto> UpdateScheduleAsync(Guid id, Guid groupScheduleId, Guid professorId, UpdateClassGroupScheduleDto dto);
    Task EndScheduleAsync(Guid id, Guid groupScheduleId, Guid professorId, DateTime endDate);
    Task DeleteScheduleAsync(Guid id, Guid groupScheduleId, Guid professorId);

    // Activities & Assessments (replicated individually)
    Task<ClassGroupOnlineActivityBatchDto> AssignOnlineActivityAsync(Guid id, Guid professorId, AssignClassGroupActivityDto dto);
    Task DeleteOnlineActivityBatchAsync(Guid id, Guid batchId, Guid professorId);
    Task<ClassGroupManualAssessmentBatchDto> CreateManualAssessmentAsync(Guid id, Guid professorId, CreateClassGroupManualAssessmentDto dto);
    Task<ClassGroupManualAssessmentBatchDto> UpdateManualAssessmentAsync(Guid id, Guid batchId, Guid professorId, UpdateClassGroupManualAssessmentGradesDto dto);
    Task DeleteManualAssessmentBatchAsync(Guid id, Guid batchId, string assessmentType, Guid professorId);

    // Pedagogical Sheets (batch toggle)
    Task<bool> ToggleSheetReleaseAsync(Guid id, Guid sheetId, Guid professorId);
}
