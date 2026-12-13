using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Aura.Application.DTOs.Auth;
using Aura.Application.Services;

namespace Aura.API.Controllers;

[Route("api/auth")]
public class AuthController : BaseApiController
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService) => _authService = authService;

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginRequestDto dto)
    {
        var result = await _authService.LoginAsync(dto);
        return Ok(result);
    }

    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthResponseDto>> Register([FromBody] RegisterRequestDto dto)
    {
        var result = await _authService.RegisterAsync(dto);
        return Created("", result);
    }

    [HttpGet("profile")]
    public async Task<ActionResult<ProfessorResponseDto>> GetProfile()
    {
        var result = await _authService.GetProfileAsync(GetProfessorId());
        return Ok(result);
    }

    [HttpPut("profile")]
    public async Task<ActionResult<ProfessorResponseDto>> UpdateProfile([FromBody] UpdateProfessorDto dto)
    {
        var result = await _authService.UpdateProfileAsync(GetProfessorId(), dto);
        return Ok(result);
    }

    [HttpPost("photo")]
    public async Task<ActionResult<ProfessorResponseDto>> UploadPhoto([FromBody] UploadProfessorPhotoDto dto)
    {
        var result = await _authService.UploadPhotoBase64Async(GetProfessorId(), dto.ImageBase64);
        return Ok(result);
    }

    [HttpDelete("photo")]
    public async Task<ActionResult<ProfessorResponseDto>> RemovePhoto()
    {
        var result = await _authService.RemovePhotoAsync(GetProfessorId());
        return Ok(result);
    }

    [HttpPost("change-password")]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult> ChangePassword([FromBody] ChangePasswordDto dto)
    {
        await _authService.ChangePasswordAsync(GetProfessorId(), dto);
        return Ok(new { message = "Senha alterada com sucesso." });
    }
}
