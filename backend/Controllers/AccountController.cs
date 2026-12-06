using System.Security.Claims;
using backend.Data;
using backend.DTOs.Account;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

public record UpdateProfileDto(
    string? FullName,
    string? ProfilePicture,
    string? Address,
    string? PhoneNumber
);

[ApiController]
[Route("api/[controller]")]
public class AccountController : ControllerBase
{
    private readonly ITokenService _tokenService;
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher = new PasswordHasher<User>();

    public AccountController(ITokenService tokenService, ApplicationDbContext context)
    {
        _tokenService = tokenService;
        _context = context;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        var existingUser = await _context.Users.FirstOrDefaultAsync(u =>
            u.Username == dto.Username || u.Email == dto.Email);
        if (existingUser != null)
        {
            if (existingUser.Username == dto.Username)
            {
                return Conflict("Username already used");
            }

            if (existingUser.Email == dto.Email)
            {
                return Conflict("Email already used");
            }
        }

        var user = new User
        {
            Username = dto.Username!,
            Email = dto.Email!,
            Role = "User"
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, dto.Password!);

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var token = _tokenService.CreateToken(user.Username, user.Role, user.Id);

        return Ok(new
        {
            id = user.Id,
            username = user.Username,
            email = user.Email,
            role = user.Role,
            fullName = user.FullName,
            profilePicture = user.ProfilePicture,
            address = user.Address,
            phoneNumber = user.PhoneNumber,
            token
        });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);

        if (user == null)
        {
            return Unauthorized("Invalid credentials");
        }

        var result = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, dto.Password!);

        if (result == PasswordVerificationResult.Failed)
        {
            return Unauthorized("Invalid credentials");
        }

        var token = _tokenService.CreateToken(user.Username, user.Role, user.Id);

        return Ok(new
        {
            id = user.Id,
            username = user.Username,
            email = user.Email,
            role = user.Role,
            fullName = user.FullName,
            profilePicture = user.ProfilePicture,
            address = user.Address,
            phoneNumber = user.PhoneNumber,
            token
        });
    }

    [HttpGet("profile")]
    [Authorize]
    public async Task<IActionResult> GetProfile()
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
        if (user is null)
        {
            return NotFound();
        }

        return Ok(new
        {
            id = user.Id,
            username = user.Username,
            email = user.Email,
            role = user.Role,
            fullName = user.FullName,
            profilePicture = user.ProfilePicture,
            address = user.Address,
            phoneNumber = user.PhoneNumber
        });
    }

    [HttpPut("profile")]
    [Authorize]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto)
    {
        var userId = GetCurrentUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
        if (user is null)
        {
            return NotFound();
        }

        user.FullName = string.IsNullOrWhiteSpace(dto.FullName)
            ? null
            : dto.FullName.Trim();
        user.ProfilePicture = string.IsNullOrWhiteSpace(dto.ProfilePicture)
            ? null
            : dto.ProfilePicture.Trim();
        user.Address = string.IsNullOrWhiteSpace(dto.Address)
            ? null
            : dto.Address.Trim();
        user.PhoneNumber = string.IsNullOrWhiteSpace(dto.PhoneNumber)
            ? null
            : dto.PhoneNumber.Trim();

        await _context.SaveChangesAsync();

        return Ok(new
        {
            id = user.Id,
            username = user.Username,
            email = user.Email,
            role = user.Role,
            fullName = user.FullName,
            profilePicture = user.ProfilePicture,
            address = user.Address,
            phoneNumber = user.PhoneNumber
        });
    }

    private int? GetCurrentUserId()
    {
        var claimValue = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub")
            ?? User.FindFirstValue("id")
            ?? User.FindFirstValue("userId");

        return int.TryParse(claimValue, out var id) ? id : null;
    }
}