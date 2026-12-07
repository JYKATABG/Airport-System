using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using backend.Data;
using backend.Dtos;
using backend.DTOs;
using backend.DTOs.Aircraft;
using backend.DTOs.TicketDTOs;
using backend.Models;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace backend.Tests.Integration;

[Collection("Database")]
public class TicketEndpointsTests : IAsyncLifetime
{
    private readonly CustomWebApplicationFactory _factory;
    private const string Route = ApiRoutes.Tickets;
    private const string FlightSchedulesRoute = ApiRoutes.FlightSchedules;
    private const int InvalidId = 681;

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private static string UniqueToken() => Guid.NewGuid().ToString("N")[..6];
    private static string UniqueSeat(char letter = 'A') => $"{Random.Shared.Next(1, 99)}{letter}";

    public TicketEndpointsTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    public async Task InitializeAsync()
    {
        await _factory.ResetDatabaseAsync();
    }

    public Task DisposeAsync() => Task.CompletedTask;

    private async Task<HttpClient> CreateUserClientAsync(int userId, string role = "User")
    {
        await IntegrationTestSeeder.EnsureUserExistsAsync(_factory, userId, role: role);
        return TestAuthHelper.CreateAuthorizedClient(_factory, userId: userId, role: role);
    }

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

        var created = await response.Content.ReadFromJsonAsync<AircraftResponseDto>(JsonOptions);
        Assert.NotNull(created);
        return created;
    }

    private static async Task<FlightScheduleResponseDto> CreateFlightScheduleAsync(
        HttpClient adminClient,
        int aircraftId)
    {
        var payload = new FlightScheduleCreateDto
        {
            FlightNumber = $"LZ{UniqueToken().ToUpperInvariant()}",
            AircraftId = aircraftId,
            DepartureAirport = "SOF",
            ArrivalAirport = "FRA",
            DepartureTime = DateTime.UtcNow.AddHours(5),
            EstimatedDurationMinutes = 165,
            TicketPrice = 175.00m
        };

        var response = await adminClient.PostAsJsonAsync(FlightSchedulesRoute, payload);
        if (response.StatusCode != HttpStatusCode.Created)
        {
            var body = await response.Content.ReadAsStringAsync();
            Assert.Fail($"CreateFlightScheduleAsync failed with {(int)response.StatusCode} ({response.StatusCode}). Body: {body}");
        }

        var created = await response.Content.ReadFromJsonAsync<FlightScheduleResponseDto>(JsonOptions);
        Assert.NotNull(created);
        return created;
    }

    private async Task SetFlightDepartureTimeAsync(int flightScheduleId, DateTime departureTimeUtc)
    {
        using var scope = _factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var entity = await dbContext.FlightSchedules.FindAsync(flightScheduleId);
        Assert.NotNull(entity);
        entity.DepartureTime = departureTimeUtc;
        await dbContext.SaveChangesAsync();
    }

    // --- POST /api/Ticket (Buy) ---

    [Fact]
    public async Task BuyTicket_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();
        var payload = new TicketCreateDto { FlightScheduleId = 1, SeatNumber = UniqueSeat('A') };

        var response = await client.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task BuyTicket_WithValidData_ReturnsCreated()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var schedule = await CreateFlightScheduleAsync(adminClient, aircraft.Id);

        var seat = UniqueSeat('A');
        var userClient = await CreateUserClientAsync(userId: 10, role: "User");
        var payload = new TicketCreateDto
        {
            FlightScheduleId = schedule.Id,
            SeatNumber = seat
        };

        var response = await userClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<TicketResponseDto>(JsonOptions);
        Assert.NotNull(created);
        Assert.Equal(schedule.Id, created.FlightScheduleId);
        Assert.Equal(seat, created.SeatNumber);
    }

    [Fact]
    public async Task BuyTicket_WithNonExistentFlight_ReturnsNotFound()
    {
        var userClient = await CreateUserClientAsync(userId: 10, role: "User");
        var payload = new TicketCreateDto
        {
            FlightScheduleId = InvalidId,
            SeatNumber = UniqueSeat('C')
        };

        var response = await userClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task BuyTicket_WithTakenSeat_ReturnsConflict()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var schedule = await CreateFlightScheduleAsync(adminClient, aircraft.Id);

        var seat = UniqueSeat('B');
        var user1Client = await CreateUserClientAsync(userId: 10, role: "User");
        var user2Client = await CreateUserClientAsync(userId: 11, role: "User");

        var payload = new TicketCreateDto
        {
            FlightScheduleId = schedule.Id,
            SeatNumber = seat
        };

        var firstBuy = await user1Client.PostAsJsonAsync(Route, payload);
        Assert.Equal(HttpStatusCode.Created, firstBuy.StatusCode);

        var secondBuy = await user2Client.PostAsJsonAsync(Route, payload);
        Assert.Equal(HttpStatusCode.Conflict, secondBuy.StatusCode);
    }

    [Fact]
    public async Task BuyTicket_ForDepartedFlight_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var schedule = await CreateFlightScheduleAsync(adminClient, aircraft.Id);

        await SetFlightDepartureTimeAsync(schedule.Id, DateTime.UtcNow.AddHours(-3));

        var userClient = await CreateUserClientAsync(userId: 10, role: "User");
        var payload = new TicketCreateDto
        {
            FlightScheduleId = schedule.Id,
            SeatNumber = UniqueSeat('A')
        };

        var response = await userClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task BuyTicket_WithInvalidSeatFormat_ReturnsBadRequest()
    {
        var userClient = await CreateUserClientAsync(userId: 10, role: "User");
        var payload = new TicketCreateDto
        {
            FlightScheduleId = 1,
            SeatNumber = "INVALID_SEAT"
        };

        var response = await userClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // --- GET /api/Ticket (GetMine) ---

    [Fact]
    public async Task GetMyTickets_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetMyTickets_ReturnsOnlyCurrentUserTickets()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var schedule = await CreateFlightScheduleAsync(adminClient, aircraft.Id);

        var seat = UniqueSeat('A');
        var user1Client = await CreateUserClientAsync(userId: 20, role: "User");
        var user2Client = await CreateUserClientAsync(userId: 21, role: "User");

        var buyResponse = await user1Client.PostAsJsonAsync(Route, new TicketCreateDto
        {
            FlightScheduleId = schedule.Id,
            SeatNumber = seat
        });
        Assert.Equal(HttpStatusCode.Created, buyResponse.StatusCode);

        var user1Tickets = await user1Client.GetFromJsonAsync<List<TicketResponseDto>>(Route, JsonOptions);
        var user2Tickets = await user2Client.GetFromJsonAsync<List<TicketResponseDto>>(Route, JsonOptions);

        Assert.NotNull(user1Tickets);
        Assert.Single(user1Tickets);
        Assert.Equal(seat, user1Tickets[0].SeatNumber);

        Assert.NotNull(user2Tickets);
        Assert.Empty(user2Tickets);
    }

    // --- GET /api/Ticket/{id} (GetById - Admin only) ---

    [Fact]
    public async Task GetTicketById_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetTicketById_WithUserRole_ReturnsForbidden()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var schedule = await CreateFlightScheduleAsync(adminClient, aircraft.Id);

        var userClient = await CreateUserClientAsync(userId: 30, role: "User");
        var createResponse = await userClient.PostAsJsonAsync(Route, new TicketCreateDto
        {
            FlightScheduleId = schedule.Id,
            SeatNumber = UniqueSeat('F')
        });
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<TicketResponseDto>(JsonOptions);
        Assert.NotNull(created);

        var response = await userClient.GetAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetTicketById_WithAdminRoleAndExistingId_ReturnsOk()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var schedule = await CreateFlightScheduleAsync(adminClient, aircraft.Id);

        var seat = UniqueSeat('D');
        var ownerClient = await CreateUserClientAsync(userId: 40, role: "User");
        var createResponse = await ownerClient.PostAsJsonAsync(Route, new TicketCreateDto
        {
            FlightScheduleId = schedule.Id,
            SeatNumber = seat
        });
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<TicketResponseDto>(JsonOptions);
        Assert.NotNull(created);

        var response = await adminClient.GetAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var fetched = await response.Content.ReadFromJsonAsync<TicketResponseDto>(JsonOptions);
        Assert.NotNull(fetched);
        Assert.Equal(created.Id, fetched.Id);
        Assert.Equal(seat, fetched.SeatNumber);
    }

    [Fact]
    public async Task GetTicketById_WithAdminRoleAndInvalidId_ReturnsNotFound()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);

        var response = await adminClient.GetAsync($"{Route}/{InvalidId}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // --- DELETE /api/Ticket/{id} (Cancel) ---

    [Fact]
    public async Task CancelTicket_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();

        var response = await client.DeleteAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CancelTicket_ByOwner_ReturnsNoContent()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var schedule = await CreateFlightScheduleAsync(adminClient, aircraft.Id);

        var ownerClient = await CreateUserClientAsync(userId: 50, role: "User");
        var createResponse = await ownerClient.PostAsJsonAsync(Route, new TicketCreateDto
        {
            FlightScheduleId = schedule.Id,
            SeatNumber = UniqueSeat('C')
        });
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<TicketResponseDto>(JsonOptions);
        Assert.NotNull(created);

        var deleteResponse = await ownerClient.DeleteAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);
    }

    [Fact]
    public async Task CancelTicket_ByAnotherUser_ReturnsForbidden()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var schedule = await CreateFlightScheduleAsync(adminClient, aircraft.Id);

        var ownerClient = await CreateUserClientAsync(userId: 60, role: "User");
        var otherUserClient = await CreateUserClientAsync(userId: 61, role: "User");

        var createResponse = await ownerClient.PostAsJsonAsync(Route, new TicketCreateDto
        {
            FlightScheduleId = schedule.Id,
            SeatNumber = UniqueSeat('A')
        });
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<TicketResponseDto>(JsonOptions);
        Assert.NotNull(created);

        var deleteResponse = await otherUserClient.DeleteAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.Forbidden, deleteResponse.StatusCode);
    }

    [Fact]
    public async Task CancelTicket_ForDepartedFlight_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var schedule = await CreateFlightScheduleAsync(adminClient, aircraft.Id);

        var ownerClient = await CreateUserClientAsync(userId: 70, role: "User");
        var createResponse = await ownerClient.PostAsJsonAsync(Route, new TicketCreateDto
        {
            FlightScheduleId = schedule.Id,
            SeatNumber = UniqueSeat('B')
        });
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<TicketResponseDto>(JsonOptions);
        Assert.NotNull(created);

        await SetFlightDepartureTimeAsync(schedule.Id, DateTime.UtcNow.AddHours(-2));

        var deleteResponse = await ownerClient.DeleteAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.BadRequest, deleteResponse.StatusCode);
    }

    [Fact]
    public async Task CancelTicket_WithInvalidId_ReturnsNotFound()
    {
        var userClient = await CreateUserClientAsync(userId: 80, role: "User");

        var deleteResponse = await userClient.DeleteAsync($"{Route}/{InvalidId}");

        Assert.Equal(HttpStatusCode.NotFound, deleteResponse.StatusCode);
    }
}