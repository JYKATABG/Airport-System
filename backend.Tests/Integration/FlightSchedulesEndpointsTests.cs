using System;
using System.Net;
using System.Net.Http.Json;
using backend.Data;
using backend.Dtos;
using backend.DTOs;
using backend.DTOs.Aircraft;
using backend.Models;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace backend.Tests.Integration;

[Collection("Database")]
public class FlightSchedulesEndpointsTests : IAsyncLifetime
{

    private readonly CustomWebApplicationFactory _factory;
    private const string Route = ApiRoutes.FlightSchedules;
    private const int invalidId = 681;

    public FlightSchedulesEndpointsTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    public async Task InitializeAsync()
    {
        await _factory.ResetDatabaseAsync();
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]


    public async Task GetAll_WithoutToken_ReturnsOk()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetAll_WithUserRole_ReturnsOk()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetAll_WithAdminRole_ReturnsOk()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetById_WithInvalidId_ReturnsNotFound()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync($"{Route}/{invalidId}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetById_WithoutToken_ReturnsOk()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var created = await CreateFlightSchedule(adminClient);

        var client = _factory.CreateClient();
        var response = await client.GetAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
    [Fact]
    public async Task GetById_WithUserRole_ReturnsOk()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var created = await CreateFlightSchedule(adminClient);

        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");
        var response = await client.GetAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
    [Fact]
    public async Task GetById_WithAdminRole_ReturnsOk()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);
        var created = await CreateFlightSchedule(client);

        var response = await client.GetAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();
        var payload = CreateFlightSchedulePayload(1);

        var response = await client.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithUserRole_ReturnsForbidden()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");
        var payload = CreateFlightSchedulePayload(1);

        var response = await client.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithValidDataAndAdminRole_ReturnsCreated()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);

        var flightSchedulePayload = CreateFlightSchedulePayload(aircraft.Id);

        var response = await adminClient.PostAsJsonAsync(Route, flightSchedulePayload);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var created = await response.Content.ReadFromJsonAsync<FlightScheduleResponseDto>();

        Assert.NotNull(created);
        Assert.Equal(flightSchedulePayload.FlightNumber, created.FlightNumber);
        Assert.Equal(aircraft.Id, created.AircraftId);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithInvalidAircraftId_ReturnsNotFound()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);

        var payload = CreateFlightSchedulePayload(999);

        var response = await adminClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithDuplicateFlightNumber_ReturnsConflict()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);

        var flightSchedulePayload = CreateFlightSchedulePayload(aircraft.Id);
        var duplicateFlightNumberPayload = new FlightScheduleCreateDto
        {
            FlightNumber = flightSchedulePayload.FlightNumber.Trim().ToUpperInvariant(),
            AircraftId = aircraft.Id,
            DepartureAirport = "SOF",
            ArrivalAirport = "FRA",
            DepartureTime = DateTime.UtcNow.AddHours(6),
            EstimatedDurationMinutes = 210,
            TicketPrice = 159.00m
        };

        var firstResponse = await adminClient.PostAsJsonAsync(Route, flightSchedulePayload);
        Assert.Equal(HttpStatusCode.Created, firstResponse.StatusCode);

        var secondResponse = await adminClient.PostAsJsonAsync(Route, duplicateFlightNumberPayload);
        Assert.Equal(HttpStatusCode.Conflict, secondResponse.StatusCode);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithInvalidDepartureTime_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);

        var payload = new FlightScheduleCreateDto
        {
            FlightNumber = $"LZ-{Random.Shared.Next(100, 999)}",
            AircraftId = aircraft.Id,
            DepartureAirport = "SOF",
            ArrivalAirport = "FRA",
            DepartureTime = DateTime.Today.AddHours(-2),
            EstimatedDurationMinutes = 210,
            TicketPrice = 159.00m
        };

        var response = await adminClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithInvalidEstimatedDurationMinutes_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);

        var payload = new FlightScheduleCreateDto
        {
            FlightNumber = $"LZ-{Random.Shared.Next(100, 999)}",
            AircraftId = aircraft.Id,
            DepartureAirport = "SOF",
            ArrivalAirport = "FRA",
            DepartureTime = DateTime.Today.AddHours(6),
            EstimatedDurationMinutes = 5000,
            TicketPrice = 159.00m
        };

        var response = await adminClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithEqualAirports_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);

        var invalidPayload = CreateFlightSchedulePayload(
        aircraftId: aircraft.Id,
        departureAirport: "SOF",
        arrivalAirport: "SOF");

        var response = await adminClient.PostAsJsonAsync(Route, invalidPayload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithInvalidIATACode_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);

        var invalidPayload = CreateFlightSchedulePayload(
        aircraftId: aircraft.Id,
        departureAirport: "123",
        arrivalAirport: "SO");

        var response = await adminClient.PostAsJsonAsync(Route, invalidPayload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateFlightSchedule_WithInvalidPrice_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);

        var invalidPayload = CreateFlightSchedulePayload(
        aircraftId: aircraft.Id,
        departureAirport: "SOF",
        arrivalAirport: "EOA",
        ticketPrice: 0);

        var response = await adminClient.PostAsJsonAsync(Route, invalidPayload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();
        var payload = CreateFlightSchedulePayload(1);

        var response = await client.PatchAsJsonAsync($"{Route}/1", payload);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithUserRole_ReturnsForbidden()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");
        var payload = CreateFlightSchedulePayload(1);

        var response = await client.PatchAsJsonAsync($"{Route}/1", payload);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithValidDataAndAdminRole_ReturnsOk()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var flightSchedule = await CreateFlightSchedule(adminClient, aircraft.Id);

        var payload = UpdateFlightSchedulePayload(aircraft.Id);

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{flightSchedule.Id}", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var updated = await response.Content.ReadFromJsonAsync<FlightScheduleResponseDto>();

        Assert.NotNull(updated);
        Assert.Equal(flightSchedule.Id, updated.Id);
        Assert.Equal("FRA", updated.ArrivalAirport);
        Assert.Equal(165, updated.EstimatedDurationMinutes);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithInvalidId_ReturnsNotFound()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);

        var payload = UpdateFlightSchedulePayload(1);

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{invalidId}", payload);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithInvalidAircraftId_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var flightSchedule = await CreateFlightSchedule(adminClient, aircraft.Id);

        var payload = new FlightScheduleUpdateDto { AircraftId = -3 };

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{flightSchedule.Id}", payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithEqualAirports_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var flightSchedule = await CreateFlightSchedule(adminClient, aircraft.Id);

        var payload = new FlightScheduleUpdateDto { DepartureAirport = "SOF", ArrivalAirport = "SOF" };

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{flightSchedule.Id}", payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithInvalidDepartureTime_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var flightSchedule = await CreateFlightSchedule(adminClient, aircraft.Id);

        var payload = new FlightScheduleUpdateDto { DepartureTime = DateTime.Today.AddHours(-2) };

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{flightSchedule.Id}", payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithInvalidEstimatedDurationMinutes_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var flightSchedule = await CreateFlightSchedule(adminClient, aircraft.Id);

        var payload = new FlightScheduleUpdateDto { EstimatedDurationMinutes = 0 };

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{flightSchedule.Id}", payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithInvalidInvalidTicketPrice_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var flightSchedule = await CreateFlightSchedule(adminClient, aircraft.Id);

        var payload = new FlightScheduleUpdateDto { TicketPrice = 0 };

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{flightSchedule.Id}", payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithDuplicateFlightNumber_ReturnsConflict()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var firstAircraft = await CreateAircraftAsync(adminClient);
        var secondAircraft = await CreateAircraftAsync(adminClient);

        var firstFlightSchedule = await CreateFlightSchedule(adminClient, firstAircraft.Id);
        var secondFlightSchedule = await CreateFlightSchedule(adminClient, secondAircraft.Id);

        var payload = new FlightScheduleUpdateDto { FlightNumber = firstFlightSchedule.FlightNumber };

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{secondFlightSchedule.Id}", payload);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task UpdateFlightSchedule_WithPriceAfterDeparturedFlight_ReturnsConflict()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);

        var flightPayload = new FlightScheduleCreateDto
        {
            FlightNumber = $"LZ-{Random.Shared.Next(100, 999)}",
            AircraftId = aircraft.Id,
            DepartureAirport = "SOF",
            ArrivalAirport = "FRA",
            DepartureTime = DateTime.UtcNow.AddHours(4),
            EstimatedDurationMinutes = 160,
            TicketPrice = 159.00m
        };

        var postResponse = await adminClient.PostAsJsonAsync(Route, flightPayload);
        Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);

        var createdFlightSchedule = await postResponse.Content.ReadFromJsonAsync<FlightScheduleResponseDto>();
        Assert.NotNull(createdFlightSchedule);

        using var scope = _factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        var scheduleEntity = await dbContext.FlightSchedules.FindAsync(createdFlightSchedule.Id);
        Assert.NotNull(scheduleEntity);

        scheduleEntity.DepartureTime = DateTime.UtcNow.AddHours(-2);
        await dbContext.SaveChangesAsync();

        var patchPayload = new FlightScheduleUpdateDto { TicketPrice = 300 };
        var response = await adminClient.PatchAsJsonAsync($"{Route}/{createdFlightSchedule.Id}", patchPayload);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task DeleteFlightSchedule_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();

        var response = await client.DeleteAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task DeleteFlightSchedule_WithUserRole_ReturnsForbidden()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");

        var response = await client.DeleteAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task DeleteFlightSchedule_WithInvalidId_ReturnsNotFound()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var response = await client.DeleteAsync($"{Route}/{invalidId}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteFlightSchedule_WithValidIdAndAdminRole_ReturnsNoContentAndNotFound()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var flightSchedule = await CreateFlightSchedule(client);
        var response = await client.DeleteAsync($"{Route}/{flightSchedule.Id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var getAfterDeleteResponse = await client.GetAsync($"{Route}/{flightSchedule.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getAfterDeleteResponse.StatusCode);

        var deleteResponse = await client.DeleteAsync($"{Route}/{flightSchedule.Id}");
        Assert.Equal(HttpStatusCode.NotFound, deleteResponse.StatusCode);

    }

    // HELPER FUNCTIONS

    private async Task<AircraftResponseDto> CreateAircraftAsync(HttpClient client, int userId = 1)
    {
        await IntegrationTestSeeder.EnsureUserExistsAsync(_factory, userId, role: "Admin");

        var payload = new AircraftCreateDto
        {
            RegistrationNumber = $"LZ-{Random.Shared.Next(1000, 9999)}",
            ModelName = "Boeing 737-800",
            TotalFlightHours = 22150.0,
            ManufactureYear = 2012,
            LastInspectionDate = DateTime.UtcNow.AddDays(-15),
            IsAirWorthy = true
        };

        var response = await client.PostAsJsonAsync(ApiRoutes.Aircraft, payload);
        response.EnsureSuccessStatusCode();

        return (await response.Content.ReadFromJsonAsync<AircraftResponseDto>())!;
    }

    private async Task<FlightScheduleResponseDto> CreateFlightSchedule(HttpClient client, int userId = 1)
    {
        var aircraft = await CreateAircraftAsync(client, userId);
        var payload = CreateFlightSchedulePayload(aircraft.Id);

        var response = await client.PostAsJsonAsync(Route, payload);
        response.EnsureSuccessStatusCode();

        return (await response.Content.ReadFromJsonAsync<FlightScheduleResponseDto>())!;
    }

    private static FlightScheduleCreateDto CreateFlightSchedulePayload(
    int aircraftId,
    string departureAirport = "SOF",
    string arrivalAirport = "LHR",
    decimal ticketPrice = 185.50m) => new()
    {
        FlightNumber = $"LZ-{Random.Shared.Next(100, 9999)}",
        AircraftId = aircraftId,
        DepartureAirport = departureAirport,
        ArrivalAirport = arrivalAirport,
        DepartureTime = DateTime.UtcNow.AddHours(2),
        EstimatedDurationMinutes = 210,
        TicketPrice = ticketPrice
    };

    private static FlightScheduleUpdateDto UpdateFlightSchedulePayload(
        int? aircraftId = null,
        string departureAirport = "SOF",
        string arrivalAirport = "FRA") => new()
        {
            FlightNumber = $"LZ-{Random.Shared.Next(100, 9999)}",
            AircraftId = aircraftId,
            DepartureAirport = departureAirport,
            ArrivalAirport = arrivalAirport,
            DepartureTime = DateTime.UtcNow.AddHours(4),
            EstimatedDurationMinutes = 165,
            TicketPrice = 210.00m
        };
}
