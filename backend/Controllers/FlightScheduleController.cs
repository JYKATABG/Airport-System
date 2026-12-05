using backend.DTOs;
using backend.Helpers;
using backend.Interfaces;
using backend.Mappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("/api/[controller]")]

public class FlightScheduleController : ControllerBase
{
    private readonly IFlightScheduleRepository _flightScheduleRepo;
    private readonly IAircraftRepository _aircraftRepo;

    public FlightScheduleController(IFlightScheduleRepository flightScheduleRepo, IAircraftRepository aircraftRepo)
    {
        _flightScheduleRepo = flightScheduleRepo;
        _aircraftRepo = aircraftRepo;
    }
    [HttpGet]
    public async Task<ActionResult<IEnumerable<FlightScheduleResponseDto>>> GetAll([FromQuery] FlightScheduleQueryObject query)
    {
        var flightSchedules = await _flightScheduleRepo.GetAllAsync(query);

        var flightSchedulesDTO = flightSchedules.Select(flight => flight.ToDto());

        return Ok(flightSchedulesDTO);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<FlightScheduleResponseDto>> GetById(int id)
    {
        var flightSchedule = await _flightScheduleRepo.GetByIdAsync(id);
        if (flightSchedule == null)
        {
            return NotFound(new { message = $"Flight schedule with Id {id} not found." });
        }

        return Ok(flightSchedule.ToDto());
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<FlightScheduleResponseDto>> Create([FromBody] FlightScheduleCreateDto dto)
    {
        var aircraft = await _aircraftRepo.GetByIdAsync(dto.AircraftId);
        if (aircraft == null)
        {
            return NotFound(new { message = $"Aircraft with Id {dto.AircraftId} not found." });
        }

        var existingFlightSchedule = await _flightScheduleRepo.ExistByFlightNumber(dto.FlightNumber);
        if (existingFlightSchedule)
        {
            return Conflict(new { message = $"Flight schedule with flight number {dto.FlightNumber} already exists." });
        }

        var flightSchedule = dto.ToFlightScheduleToCreateDto();

        await _flightScheduleRepo.CreateAsync(flightSchedule);
        await _flightScheduleRepo.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { Id = flightSchedule.Id }, flightSchedule.ToDto());
    }

    [Authorize(Roles = "Admin")]
    [HttpPatch("{id:int}")]
    public async Task<ActionResult<FlightScheduleResponseDto>> Update(int id, [FromBody] FlightScheduleUpdateDto dto)
    {
        var flightSchedule = await _flightScheduleRepo.GetByIdAsync(id);
        if (flightSchedule == null)
        {
            return NotFound(new { message = $"Flight schedule with Id {id} not found." });
        }
        string? normalizedFlightNumber = null;
        if (!string.IsNullOrWhiteSpace(dto.FlightNumber))
        {
            normalizedFlightNumber = dto.FlightNumber.Trim().ToUpperInvariant();
            if (!string.Equals(flightSchedule.FlightNumber, normalizedFlightNumber, StringComparison.OrdinalIgnoreCase))
            {
                var exists = await _flightScheduleRepo.ExistByFlightNumber(dto.FlightNumber);
                if (exists)
                {
                    return Conflict(new { message = $"Flight schedule with flight number {dto.FlightNumber} already exists." });
                }
            }
        }

        if (dto.AircraftId.HasValue && flightSchedule.AircraftId != dto.AircraftId.Value)
        {
            var existingAircraftId = await _aircraftRepo.GetByIdAsync(dto.AircraftId.Value);
            if (existingAircraftId == null)
            {
                return BadRequest(new { message = $"Aircraft with Id {dto.AircraftId} doesn't exist" });
            }
        }

        var targetDeparture = (dto.DepartureAirport ?? flightSchedule.DepartureAirport).Trim().ToUpperInvariant();
        var targetArrival = (dto.ArrivalAirport ?? flightSchedule.ArrivalAirport).Trim().ToUpperInvariant();

        if ((dto.DepartureAirport is not null || dto.ArrivalAirport is not null) && targetDeparture == targetArrival)
        {
            return BadRequest(new { message = $"Departure airport cannot be the same as arrival airport." });
        }

        if (dto.TicketPrice.HasValue && flightSchedule.DepartureTime <= DateTime.UtcNow)
        {
            return Conflict(new { message = $"The ticket price cannot be changed for a plane that has already departed." });
        }

        flightSchedule.ApplyPartialUpdate(dto);
        flightSchedule.FlightNumber = flightSchedule.FlightNumber.Trim().ToUpperInvariant();
        flightSchedule.DepartureAirport = targetDeparture;
        flightSchedule.ArrivalAirport = targetArrival;
        await _flightScheduleRepo.SaveChangesAsync();

        return Ok(flightSchedule.ToDto());
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<ActionResult> Delete(int id)
    {
        var flightSchedule = await _flightScheduleRepo.GetByIdAsync(id);
        if (flightSchedule == null)
        {
            return NotFound(new { message = $"Flight schedule with Id {id} not found." });
        }

        _flightScheduleRepo.Remove(flightSchedule);
        await _flightScheduleRepo.SaveChangesAsync();

        return NoContent();
    }
}
