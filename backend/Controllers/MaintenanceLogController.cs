using System;
using backend.DTOs;
using backend.Helpers;
using backend.Interfaces;
using backend.Mappers;
using backend.Repositories;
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

    public MaintenanceLogController(IMaintenanceLogRepository maintenanceLogRepo, IAircraftRepository aircraftRepo)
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

        var existingMaintenanceLog = await _maintenanceLogRepo.ExistByTechnicianName(dto.TechnicianName);
        if (existingMaintenanceLog)
        {
            return Conflict(new { message = $"Maintenance log with technician name {dto.TechnicianName} already exists." });
        }

        var maintenanceLog = dto.ToMaintenanceLogToCreateDto();

        await _maintenanceLogRepo.CreateAsync(maintenanceLog);
        await _maintenanceLogRepo.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { Id = maintenanceLog.Id }, maintenanceLog.ToDto());
    }

    [Authorize(Roles = "Admin")]
    [HttpPatch("{id:int}")]
    public async Task<ActionResult<MaintenanceLogResponseDto>> Update(int id, [FromBody] MaintenanceLogUpdateDto dto)
    {
        var existingLog = await _maintenanceLogRepo.GetByIdAsync(id);
        if (existingLog == null)
        {
            return NotFound(new { message = $"Maintenance log with Id {id} not found." });
        }

        if (dto.LoggedAt.HasValue && dto.LoggedAt.Value > DateTime.UtcNow)
        {
            return BadRequest(new { message = "Maintenance log date cannot be in the future." });
        }

        if (dto.AircraftId.HasValue)
        {
            var aircraft = await _aircraftRepo.GetByIdAsync(dto.AircraftId.Value);
            if (aircraft == null)
            {
                return NotFound(new { message = $"Aircraft with Id {dto.AircraftId.Value} not found." });
            }
        }

        if (!string.IsNullOrWhiteSpace(dto.TechnicianName))
        {
            var normalizedTechnician = dto.TechnicianName.Trim();
            var isDifferentTechnician = !string.Equals(
                existingLog.TechnicianName.Trim(),
                normalizedTechnician,
                StringComparison.OrdinalIgnoreCase);

            if (isDifferentTechnician && await _maintenanceLogRepo.ExistByTechnicianName(normalizedTechnician))
            {
                return Conflict(new { message = $"Maintenance log with technician name {normalizedTechnician} already exists." });
            }
        }

        existingLog.ApplyPartialUpdate(dto);
        await _maintenanceLogRepo.SaveChangesAsync();

        return Ok(existingLog.ToDto());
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
