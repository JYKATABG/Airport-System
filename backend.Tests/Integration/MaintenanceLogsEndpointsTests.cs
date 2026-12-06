using System.Net;
using System.Net.Http.Json;
using backend.Dtos;
using backend.DTOs;
using backend.DTOs.Aircraft;
using backend.Models;
using backend.Tests.Integration;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

[Collection("Database")]
public class MaintenanceLogEndpointsTests : IAsyncLifetime
{
    private readonly CustomWebApplicationFactory _factory;
    private const string Route = ApiRoutes.MaintenanceLogs;
    private const int InvalidId = 681;

    public MaintenanceLogEndpointsTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    public async Task InitializeAsync()
    {
        await _factory.ResetDatabaseAsync();
    }

    public Task DisposeAsync() => Task.CompletedTask;

    private static MaintenanceLogCreateDto CreateValidLogPayload(
        int aircraftId,
        string? technicianName = null,
        string workDescription = "Replaced hydraulic pump and checked landing gear seals",
        double costUsd = 450.0,
        DateTime? loggedAt = null,
        bool isCriticalRepair = false) => new()
        {
            AircraftId = aircraftId,
            TechnicianName = technicianName ?? $"Georgi Dimitrov {Guid.NewGuid().ToString("N")[..6]}",
            WorkDescription = workDescription,
            CostUsd = costUsd,
            LoggedAt = loggedAt ?? DateTime.UtcNow.AddHours(-1),
            IsCriticalRepair = isCriticalRepair
        };

    [Fact]
    public async Task GetAllMaintenanceLogs_ReturnsOk()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var logs = await response.Content.ReadFromJsonAsync<List<MaintenanceLogResponseDto>>();
        Assert.NotNull(logs);
    }

    [Fact]
    public async Task GetMaintenanceLogById_WithInvalidId_ReturnsNotFound()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");

        var response = await client.GetAsync($"{Route}/{InvalidId}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetMaintenanceLogById_WithExistingId_ReturnsOk()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var created = await CreateMaintenanceLogAsync(adminClient, aircraft.Id);

        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");
        var getResponse = await client.GetAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        var fetched = await getResponse.Content.ReadFromJsonAsync<MaintenanceLogResponseDto>();
        Assert.NotNull(fetched);
        Assert.Equal(created.Id, fetched.Id);
        Assert.Equal(created.TechnicianName, fetched.TechnicianName);
    }

    [Fact]
    public async Task CreateMaintenanceLog_WithValidData_ReturnsCreated()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var payload = CreateValidLogPayload(aircraft.Id, costUsd: 1250.50, isCriticalRepair: true);

        var response = await adminClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var created = await response.Content.ReadFromJsonAsync<MaintenanceLogResponseDto>();
        Assert.NotNull(created);
        Assert.True(created.Id > 0);
        Assert.Equal(aircraft.Id, created.AircraftId);
        Assert.Equal(payload.TechnicianName, created.TechnicianName);
        Assert.Equal(payload.WorkDescription, created.WorkDescription);
        Assert.Equal(payload.CostUsd, created.CostUsd);
        Assert.True(created.IsCriticalRepair);
    }

    [Fact]
    public async Task CreateMaintenanceLog_WithNonExistentAircraft_ReturnsNotFound()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var payload = CreateValidLogPayload(aircraftId: InvalidId);

        var response = await adminClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreateMaintenanceLog_WithDuplicateTechnicianName_ReturnsConflict()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var sharedTechnician = $"Nikolay Ivanov {Guid.NewGuid().ToString("N")[..6]}";

        var firstPayload = CreateValidLogPayload(aircraft.Id, technicianName: sharedTechnician);
        var secondPayload = CreateValidLogPayload(aircraft.Id, technicianName: sharedTechnician);

        var firstResponse = await adminClient.PostAsJsonAsync(Route, firstPayload);
        Assert.Equal(HttpStatusCode.Created, firstResponse.StatusCode);

        var secondResponse = await adminClient.PostAsJsonAsync(Route, secondPayload);
        Assert.Equal(HttpStatusCode.Conflict, secondResponse.StatusCode);
    }

    [Fact]
    public async Task CreateMaintenanceLog_WithFutureLoggedAt_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var payload = CreateValidLogPayload(
            aircraft.Id,
            loggedAt: DateTime.UtcNow.AddDays(1));

        var response = await adminClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateMaintenanceLog_WithInvalidCost_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var payload = CreateValidLogPayload(aircraft.Id, costUsd: 0);

        var response = await adminClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateMaintenanceLog_WithShortDescription_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var payload = CreateValidLogPayload(aircraft.Id, workDescription: "abcd");

        var response = await adminClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateMaintenanceLog_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();
        var payload = CreateValidLogPayload(1);

        var response = await client.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CreateMaintenanceLog_WithUserRole_ReturnsForbidden()
    {
        var userClient = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");
        var payload = CreateValidLogPayload(1);

        var response = await userClient.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task UpdateMaintenanceLog_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();
        var payload = new MaintenanceLogUpdateDto { CostUsd = 500 };

        var response = await client.PatchAsJsonAsync($"{Route}/1", payload);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task UpdateMaintenanceLog_WithUserRole_ReturnsForbidden()
    {
        var userClient = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");
        var payload = new MaintenanceLogUpdateDto { CostUsd = 500 };

        var response = await userClient.PatchAsJsonAsync($"{Route}/1", payload);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task UpdateMaintenanceLog_WithValidDataAndAdminRole_ReturnsOk()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var createPayload = CreateValidLogPayload(aircraft.Id, costUsd: 300, isCriticalRepair: false);

        var createResponse = await adminClient.PostAsJsonAsync(Route, createPayload);
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<MaintenanceLogResponseDto>();
        Assert.NotNull(created);

        var updatePayload = new MaintenanceLogUpdateDto
        {
            WorkDescription = "Updated landing gear inspection and replaced brake valve",
            CostUsd = 890.50,
            IsCriticalRepair = true
        };

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{created.Id}", updatePayload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var updated = await response.Content.ReadFromJsonAsync<MaintenanceLogResponseDto>();
        Assert.NotNull(updated);
        Assert.Equal(created.Id, updated.Id);
        Assert.Equal(updatePayload.WorkDescription, updated.WorkDescription);
        Assert.Equal(890.50, updated.CostUsd);
        Assert.True(updated.IsCriticalRepair);
    }

    [Fact]
    public async Task UpdateMaintenanceLog_WithInvalidId_ReturnsNotFound()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var payload = new MaintenanceLogUpdateDto { CostUsd = 200 };

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{InvalidId}", payload);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateMaintenanceLog_WithNonExistentAircraftId_ReturnsNotFound()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var createPayload = CreateValidLogPayload(aircraft.Id);

        var createResponse = await adminClient.PostAsJsonAsync(Route, createPayload);
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<MaintenanceLogResponseDto>();
        Assert.NotNull(created);

        var payload = new MaintenanceLogUpdateDto { AircraftId = InvalidId };
        var response = await adminClient.PatchAsJsonAsync($"{Route}/{created.Id}", payload);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateMaintenanceLog_WithFutureLoggedAt_ReturnsBadRequest()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var createPayload = CreateValidLogPayload(aircraft.Id);

        var createResponse = await adminClient.PostAsJsonAsync(Route, createPayload);
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<MaintenanceLogResponseDto>();
        Assert.NotNull(created);

        var payload = new MaintenanceLogUpdateDto { LoggedAt = DateTime.UtcNow.AddDays(2) };
        var response = await adminClient.PatchAsJsonAsync($"{Route}/{created.Id}", payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateMaintenanceLog_WithDuplicateTechnicianName_ReturnsConflict()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);

        var firstTech = $"Petar Georgiev {Guid.NewGuid().ToString("N")[..6]}";
        var secondTech = $"Stefan Stoyanov {Guid.NewGuid().ToString("N")[..6]}";

        var firstResponse = await adminClient.PostAsJsonAsync(Route, CreateValidLogPayload(aircraft.Id, technicianName: firstTech));
        var secondResponse = await adminClient.PostAsJsonAsync(Route, CreateValidLogPayload(aircraft.Id, technicianName: secondTech));
        Assert.Equal(HttpStatusCode.Created, firstResponse.StatusCode);
        Assert.Equal(HttpStatusCode.Created, secondResponse.StatusCode);

        var secondLog = await secondResponse.Content.ReadFromJsonAsync<MaintenanceLogResponseDto>();
        Assert.NotNull(secondLog);

        var payload = new MaintenanceLogUpdateDto { TechnicianName = firstTech };
        var response = await adminClient.PatchAsJsonAsync($"{Route}/{secondLog.Id}", payload);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task DeleteMaintenanceLog_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();

        var response = await client.DeleteAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task DeleteMaintenanceLog_WithUserRole_ReturnsForbidden()
    {
        var userClient = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");

        var response = await userClient.DeleteAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task DeleteMaintenanceLog_WithInvalidId_ReturnsNotFound()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);

        var response = await adminClient.DeleteAsync($"{Route}/{InvalidId}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteMaintenanceLog_WithValidIdAndAdminRole_ReturnsNoContentAndNotFoundOnSecondDelete()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var aircraft = await CreateAircraftAsync(adminClient);
        var payload = CreateValidLogPayload(aircraft.Id);

        var createResponse = await adminClient.PostAsJsonAsync(Route, payload);
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<MaintenanceLogResponseDto>();
        Assert.NotNull(created);

        var deleteResponse = await adminClient.DeleteAsync($"{Route}/{created.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        var getAfterDelete = await adminClient.GetAsync($"{Route}/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getAfterDelete.StatusCode);

        var secondDelete = await adminClient.DeleteAsync($"{Route}/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, secondDelete.StatusCode);
    }

    // HELPER METHODS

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

    private static async Task<MaintenanceLogResponseDto> CreateMaintenanceLogAsync(
    HttpClient adminClient,
    int aircraftId,
    string? technicianName = null,
    double costUsd = 450.0,
    bool isCriticalRepair = false)
    {
        var payload = CreateValidLogPayload(
            aircraftId,
            technicianName: technicianName,
            costUsd: costUsd,
            isCriticalRepair: isCriticalRepair);

        var response = await adminClient.PostAsJsonAsync(Route, payload);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var created = await response.Content.ReadFromJsonAsync<MaintenanceLogResponseDto>();
        Assert.NotNull(created);
        return created;
    }
}