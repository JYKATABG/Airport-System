using System;
using System.Net;
using System.Net.Http.Json;
using backend.Dtos;
using backend.DTOs;
using backend.DTOs.Aircraft;
using backend.Models;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;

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
    public async Task CreateFlightSchedule_WithoutToken_ReturnsUnauthorized() {
        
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
    string arrivalAirport = "LHR") => new()
    {
        FlightNumber = $"LZ-{Random.Shared.Next(100, 999)}",
        AircraftId = aircraftId,
        DepartureAirport = departureAirport,
        ArrivalAirport = arrivalAirport,
        DepartureTime = DateTime.UtcNow.AddHours(2),
        EstimatedDurationMinutes = 210,
        TicketPrice = 185.50m
    };

    private static FlightScheduleUpdateDto UpdateFlightSchedulePayload(
        int? aircraftId = null,
        string departureAirport = "SOF",
        string arrivalAirport = "FRA") => new()
        {
            FlightNumber = $"LZ-{Random.Shared.Next(100, 999)}",
            AircraftId = aircraftId,
            DepartureAirport = departureAirport,
            ArrivalAirport = arrivalAirport,
            DepartureTime = DateTime.UtcNow.AddHours(4),
            EstimatedDurationMinutes = 165,
            TicketPrice = 210.00m
        };
}
