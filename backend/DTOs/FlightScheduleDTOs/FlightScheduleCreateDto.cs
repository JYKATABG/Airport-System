using System;
using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;

namespace backend.DTOs;

public class FlightScheduleCreateDto : IValidatableObject
{
    [Required(ErrorMessage = "Flight number is required.")]
    [RegularExpression(@"^[A-Z0-9-]+$", ErrorMessage = "Flight number must include only uppercase letters, numbers, and dashes (e.g. LZ-101).")]
    public string FlightNumber { get; set; } = string.Empty;

    [Required(ErrorMessage = "Aircraft ID is required.")]
    [Range(1, int.MaxValue, ErrorMessage = "Aircraft ID must be a positive integer.")]
    public int AircraftId { get; set; }

    [Required(ErrorMessage = "Departure airport is required.")]
    [RegularExpression(@"^[A-Z]{3}$", ErrorMessage = "Departure airport must be a valid 3-letter IATA code.")]
    public string DepartureAirport { get; set; } = string.Empty;

    [Required(ErrorMessage = "Arrival airport is required.")]
    [RegularExpression(@"^[A-Z]{3}$", ErrorMessage = "Arrival airport must be a valid 3-letter IATA code.")]
    public string ArrivalAirport { get; set; } = string.Empty;

    [Required(ErrorMessage = "Departure time is required.")]
    public DateTime DepartureTime { get; set; }

    [Range(15, 1440, ErrorMessage = "Estimated duration minutes must be between 15 and 1440.")]
    public int EstimatedDurationMinutes { get; set; }

    [Range(0.01, double.MaxValue, ErrorMessage = "Ticket price must be greater than zero.")]
    public decimal TicketPrice { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (DepartureTime <= DateTime.UtcNow.AddSeconds(-5))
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
