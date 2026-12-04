using System;
using System.ComponentModel.DataAnnotations;

namespace backend.DTOs;

public class FlightScheduleUpdateDto : IValidatableObject
{
    [RegularExpression(@"^[A-Z0-9-]+$", ErrorMessage = "Flight number must include only uppercase letters, numbers, and dashes (e.g. LZ-101).")]
    public string? FlightNumber { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Aircraft ID must be a positive integer.")]
    public int? AircraftId { get; set; }

    [RegularExpression(@"^[A-Z]{3}$", ErrorMessage = "Departure airport must be a valid 3-letter IATA code.")]
    public string? DepartureAirport { get; set; }

    [RegularExpression(@"^[A-Z]{3}$", ErrorMessage = "Arrival airport must be a valid 3-letter IATA code.")]
    public string? ArrivalAirport { get; set; }

    public DateTime? DepartureTime { get; set; }

    [Range(15, 1440, ErrorMessage = "Estimated duration minutes must be between 15 and 1440.")]
    public int? EstimatedDurationMinutes { get; set; }

    [Range(0.01, double.MaxValue, ErrorMessage = "Ticket price must be greater than zero.")]
    public decimal? TicketPrice { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (DepartureTime.HasValue && DepartureTime.Value <= DateTime.UtcNow.AddSeconds(-5))
        {
            yield return new ValidationResult(
                "Departure time must be in the future.",
                [nameof(DepartureTime)]
            );
        }

        if (!string.IsNullOrWhiteSpace(DepartureAirport) &&
            !string.IsNullOrWhiteSpace(ArrivalAirport) &&
            string.Equals(DepartureAirport.Trim(), ArrivalAirport.Trim(), StringComparison.OrdinalIgnoreCase))
        {
            yield return new ValidationResult(
                "Departure and arrival airports cannot be the same.",
                [nameof(DepartureAirport), nameof(ArrivalAirport)]
            );
        }
    }
}
