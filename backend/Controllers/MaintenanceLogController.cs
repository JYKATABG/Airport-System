using backend.DTOs;
using backend.Helpers;
using backend.Interfaces;
using backend.Mappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class MaintenanceLogController : ControllerBase
{
    private readonly IMaintenanceLogRepository _maintenanceLogRepo;
    private readonly IAircraftRepository _aircraftRepo;

    public MaintenanceLogController(
        IMaintenanceLogRepository maintenanceLogRepo,
        IAircraftRepository aircraftRepo)
    {
        _maintenanceLogRepo = maintenanceLogRepo;
        _aircraftRepo = aircraftRepo;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<MaintenanceLogResponseDto>>> GetAll([FromQuery] MaintenanceLogQueryObject query)
    {
        var maintenanceLogs = await _maintenanceLogRepo.GetAllAsync(query);
        var maintenanceLogDTOs = maintenanceLogs.Select(log => log.ToDto());
        return Ok(maintenanceLogDTOs);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<MaintenanceLogResponseDto>> GetById(int id)
    {
        var existingMaintenanceLog = await _maintenanceLogRepo.GetByIdAsync(id);
        if (existingMaintenanceLog == null)
        {
            return NotFound(new { message = $"Maintenance log with Id {id} not found." });
        }

        return Ok(existingMaintenanceLog.ToDto());
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<MaintenanceLogResponseDto>> Create([FromBody] MaintenanceLogCreateDto dto)
    {
        var aircraft = await _aircraftRepo.GetByIdAsync(dto.AircraftId);
        if (aircraft == null)
        {
            return NotFound(new { message = $"Aircraft with Id {dto.AircraftId} not found." });
        }

        var maintenanceLog = dto.ToMaintenanceLogToCreateDto();

        await _maintenanceLogRepo.CreateAsync(maintenanceLog);
        await _maintenanceLogRepo.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { Id = maintenanceLog.Id }, maintenanceLog.ToDto());
    }

    [HttpPatch("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<MaintenanceLogResponseDto>> Update(int id, [FromBody] MaintenanceLogUpdateDto dto)
    {
        var maintenanceLog = await _maintenanceLogRepo.GetByIdAsync(id);
        if (maintenanceLog == null)
        {
            return NotFound(new { message = $"Maintenance log with Id {id} not found." });
        }

        if (dto.AircraftId.HasValue && maintenanceLog.AircraftId != dto.AircraftId.Value)
        {
            var aircraft = await _aircraftRepo.GetByIdAsync(dto.AircraftId.Value);
            if (aircraft == null)
            {
                return BadRequest(new { message = $"Aircraft with Id {dto.AircraftId.Value} doesn't exist." });
            }
            maintenanceLog.AircraftId = dto.AircraftId.Value;
        }

        if (!string.IsNullOrWhiteSpace(dto.TechnicianName))
        {
            maintenanceLog.TechnicianName = dto.TechnicianName.Trim();
        }

        if (!string.IsNullOrWhiteSpace(dto.WorkDescription))
        {
            maintenanceLog.WorkDescription = dto.WorkDescription.Trim();
        }

        if (dto.CostUsd.HasValue)
        {
            maintenanceLog.CostUsd = dto.CostUsd.Value;
        }

        if (dto.LoggedAt.HasValue)
        {
            if (dto.LoggedAt.Value > DateTime.UtcNow)
            {
                return BadRequest(new { message = "Maintenance log date cannot be in the future." });
            }
            maintenanceLog.LoggedAt = dto.LoggedAt.Value;
        }

        if (dto.IsCriticalRepair.HasValue)
        {
            maintenanceLog.IsCriticalRepair = dto.IsCriticalRepair.Value;
        }

        await _maintenanceLogRepo.SaveChangesAsync();

        return Ok(maintenanceLog.ToDto());
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult> Remove(int id)
    {
        var maintenanceLog = await _maintenanceLogRepo.GetByIdAsync(id);
        if (maintenanceLog == null)
        {
            return NotFound(new { message = $"Maintenance log with Id {id} not found." });
        }

        _maintenanceLogRepo.Remove(maintenanceLog);
        await _maintenanceLogRepo.SaveChangesAsync();

        return NoContent();
    }
}