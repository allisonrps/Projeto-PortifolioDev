using Microsoft.AspNetCore.Mvc;
using Aura.Application.DTOs.Classes;
using Aura.Application.Services;

namespace Aura.API.Controllers;

[Route("api/classes")]
public class ClassGroupsController : BaseApiController
{
    private readonly IClassGroupService _classGroupService;

    public ClassGroupsController(IClassGroupService classGroupService)
    {
        _classGroupService = classGroupService;
    }

    [HttpGet]
    public async Task<ActionResult<List<ClassGroupResponseDto>>> GetAll()
        => Ok(await _classGroupService.GetByProfessorIdAsync(GetProfessorId()));

    [HttpGet("{id}")]
    public async Task<ActionResult<ClassGroupDetailDto>> GetDetail(Guid id)
        => Ok(await _classGroupService.GetDetailAsync(id, GetProfessorId()));

    [HttpPost]
    public async Task<ActionResult<ClassGroupResponseDto>> Create([FromBody] CreateClassGroupDto dto)
        => Ok(await _classGroupService.CreateAsync(GetProfessorId(), dto));

    [HttpPut("{id}")]
    public async Task<ActionResult<ClassGroupResponseDto>> Update(Guid id, [FromBody] UpdateClassGroupDto dto)
        => Ok(await _classGroupService.UpdateAsync(id, GetProfessorId(), dto));

    [HttpDelete("{id}")]
    public async Task<ActionResult> Delete(Guid id)
    {
        await _classGroupService.DeleteAsync(id, GetProfessorId());
        return NoContent();
    }

    [HttpPost("{id}/members")]
    public async Task<ActionResult<ClassGroupDetailDto>> AddMembers(Guid id, [FromBody] AddClassGroupMembersDto dto)
        => Ok(await _classGroupService.AddMembersAsync(id, GetProfessorId(), dto));

    [HttpDelete("{id}/members/{studentId}")]
    public async Task<ActionResult> RemoveMember(Guid id, Guid studentId)
    {
        await _classGroupService.RemoveMemberAsync(id, studentId, GetProfessorId());
        return NoContent();
    }

    [HttpPost("{id}/lessons")]
    public async Task<ActionResult<ClassGroupLessonDto>> CreateLesson(Guid id, [FromBody] CreateClassGroupLessonDto dto)
        => Ok(await _classGroupService.CreateLessonAsync(id, GetProfessorId(), dto));

    [HttpPut("{id}/lessons/{groupLessonId}")]
    public async Task<ActionResult<ClassGroupLessonDto>> UpdateLesson(Guid id, Guid groupLessonId, [FromBody] UpdateClassGroupLessonDto dto)
        => Ok(await _classGroupService.UpdateLessonAsync(id, groupLessonId, GetProfessorId(), dto));

    [HttpDelete("{id}/lessons/{groupLessonId}")]
    public async Task<ActionResult> DeleteLesson(Guid id, Guid groupLessonId)
    {
        await _classGroupService.DeleteLessonAsync(id, groupLessonId, GetProfessorId());
        return NoContent();
    }

    [HttpPost("{id}/schedules")]
    public async Task<ActionResult<ClassGroupScheduleDto>> CreateSchedule(Guid id, [FromBody] CreateClassGroupScheduleDto dto)
        => Ok(await _classGroupService.CreateScheduleAsync(id, GetProfessorId(), dto));

    [HttpPut("{id}/schedules/{groupScheduleId}")]
    public async Task<ActionResult<ClassGroupScheduleDto>> UpdateSchedule(Guid id, Guid groupScheduleId, [FromBody] UpdateClassGroupScheduleDto dto)
        => Ok(await _classGroupService.UpdateScheduleAsync(id, groupScheduleId, GetProfessorId(), dto));

    [HttpPost("{id}/schedules/{groupScheduleId}/end")]
    public async Task<ActionResult> EndSchedule(Guid id, Guid groupScheduleId, [FromBody] EndClassGroupScheduleDto dto)
    {
        await _classGroupService.EndScheduleAsync(id, groupScheduleId, GetProfessorId(), dto.EndDate);
        return NoContent();
    }

    [HttpDelete("{id}/schedules/{groupScheduleId}")]
    public async Task<ActionResult> DeleteSchedule(Guid id, Guid groupScheduleId)
    {
        await _classGroupService.DeleteScheduleAsync(id, groupScheduleId, GetProfessorId());
        return NoContent();
    }

    [HttpPost("{id}/activities/assign")]
    public async Task<ActionResult<ClassGroupOnlineActivityBatchDto>> AssignActivity(Guid id, [FromBody] AssignClassGroupActivityDto dto)
        => Ok(await _classGroupService.AssignOnlineActivityAsync(id, GetProfessorId(), dto));

    [HttpDelete("{id}/activities/{batchId}")]
    public async Task<ActionResult> DeleteActivityBatch(Guid id, Guid batchId)
    {
        await _classGroupService.DeleteOnlineActivityBatchAsync(id, batchId, GetProfessorId());
        return NoContent();
    }

    [HttpPost("{id}/assessments")]
    public async Task<ActionResult<ClassGroupManualAssessmentBatchDto>> CreateManualAssessment(Guid id, [FromBody] CreateClassGroupManualAssessmentDto dto)
        => Ok(await _classGroupService.CreateManualAssessmentAsync(id, GetProfessorId(), dto));

    [HttpPut("{id}/assessments/{batchId}")]
    public async Task<ActionResult<ClassGroupManualAssessmentBatchDto>> UpdateManualAssessment(Guid id, Guid batchId, [FromBody] UpdateClassGroupManualAssessmentGradesDto dto)
        => Ok(await _classGroupService.UpdateManualAssessmentAsync(id, batchId, GetProfessorId(), dto));

    [HttpDelete("{id}/assessments/{batchId}")]
    public async Task<ActionResult> DeleteManualAssessment(Guid id, Guid batchId, [FromQuery] string type = "exam")
    {
        await _classGroupService.DeleteManualAssessmentBatchAsync(id, batchId, type, GetProfessorId());
        return NoContent();
    }

    [HttpPost("{id}/sheets/{sheetId}/toggle")]
    public async Task<ActionResult> ToggleSheet(Guid id, Guid sheetId)
    {
        var released = await _classGroupService.ToggleSheetReleaseAsync(id, sheetId, GetProfessorId());
        return Ok(new { released });
    }
}
