using System;
using System.Net;
using System.Net.Http.Json;
using backend.Dtos;
using backend.DTOs.Aircraft;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;

namespace backend.Tests.Integration;

public class AircraftEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Route = ApiRoutes.Aircraft;
    private const int InvalidId = 681;
    private readonly WebApplicationFactory<Program> _factory;

    public AircraftEndpointsTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task GetAll_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetAll_WithUserRole_ReturnsForbidden()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetAll_WithAdminRole_ReturnsOk()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var response = await client.GetAsync(Route);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetById_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetById_WithUserRole_ReturnsForbidden()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");

        var response = await client.GetAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task GetById_WithInvalidId_ReturnsNotFound()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var response = await client.GetAsync($"{Route}/{InvalidId}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetById_WithAdminRole_ReturnsOkAndExpectedContent()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);
        var created = await CreateAircraftAsync(client);

        var response = await client.GetAsync($"{Route}/{created.Id}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var aircraft = await response.Content.ReadFromJsonAsync<AircraftResponseDto>();
        Assert.NotNull(aircraft);
        Assert.Equal(created.Id, aircraft.Id);
        Assert.Equal(created.RegistrationNumber, aircraft.RegistrationNumber);
        Assert.Equal("Boeing 737-800", aircraft.ModelName);
    }

    [Fact]
    public async Task CreateAircraft_WithValidData_ReturnsCreated()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var payload = new AircraftCreateDto
        {
            RegistrationNumber = $"LZ-{Guid.NewGuid().ToString("N")[..5].ToUpper()}",
            ModelName = "Boeing 737-800",
            TotalFlightHours = 22150.0,
            ManufactureYear = 2012,
            LastInspectionDate = new DateTime(2026, 10, 1, 0, 0, 0, DateTimeKind.Utc),
            IsAirWorthy = true
        };

        var response = await client.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task CreateAircraft_WithInvalidData_ReturnsBadRequest()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var payload = new { };

        var response = await client.PostAsJsonAsync(Route, payload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateAircraft_WithoutToken_ReturnsUnauthorized()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var created = await CreateAircraftAsync(adminClient);

        var dto = new AircraftUpdateDto
        {
            TotalFlightHours = 24150.0,
            ManufactureYear = 2014,
        };

        var response = await adminClient.PatchAsJsonAsync($"{Route}/{created.Id}", dto);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task UpdateAircraft_WithUserRole_ReturnsForbidden()
    {
        var adminClient = TestAuthHelper.CreateAdminClient(_factory);
        var created = await CreateAircraftAsync(adminClient);

        var userClient = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");
        var dto = new AircraftUpdateDto
        {
            TotalFlightHours = 24150.0,
            ManufactureYear = 2014,
        };

        var response = await userClient.PatchAsJsonAsync($"{Route}/{created.Id}", dto);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task UpdateAircraft_WithValidDataAndAdminRole_ReturnsOkOrNoContent()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);
        var created = await CreateAircraftAsync(client);

        var dto = new AircraftUpdateDto
        {
            TotalFlightHours = 24150.0,
            ManufactureYear = 2014,
        };

        var response = await client.PatchAsJsonAsync($"{Route}/{created.Id}", dto);

        Assert.True(
            response.StatusCode is HttpStatusCode.OK or HttpStatusCode.NoContent,
            $"Unexpected status code: {response.StatusCode}"
        );

        var getResponse = await client.GetAsync($"{Route}/{created.Id}");
        getResponse.EnsureSuccessStatusCode();

        var updated = await getResponse.Content.ReadFromJsonAsync<AircraftResponseDto>();
        Assert.NotNull(updated);
        Assert.Equal(24150.0, updated.TotalFlightHours);
        Assert.Equal(2014, updated.ManufactureYear);
    }

    [Fact]
    public async Task UpdateAircraft_WithInvalidDataAndAdminRole_ReturnsBadRequest()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);
        var created = await CreateAircraftAsync(client);

        var invalidPayload = new { TotalFlightHours = -100, ManufactureYear = "Invalid" };

        var response = await client.PatchAsJsonAsync($"{Route}/${created.Id}", invalidPayload);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateAircraft_WithInvalidId_ReturnsNotFound()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var dto = new AircraftUpdateDto
        {
            TotalFlightHours = 24150.0,
            ManufactureYear = 2014,
        };

        var response = await client.PatchAsJsonAsync($"{Route}/{InvalidId}", dto);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteAircraft_WithoutToken_ReturnsUnauthorized()
    {
        var client = _factory.CreateClient();

        var response = await client.DeleteAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task DeleteAircraft_WithUserRole_ReturnsForbidden()
    {
        var client = TestAuthHelper.CreateAuthorizedClient(_factory, role: "User");

        var response = await client.DeleteAsync($"{Route}/1");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task DeleteAircraft_WithInvalidId_ReturnsNotFound()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var response = await client.DeleteAsync($"{Route}/{InvalidId}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteAircraft_WithValidId_ReturnsNoContent()
    {
        var client = TestAuthHelper.CreateAdminClient(_factory);

        var created = await CreateAircraftAsync(client);

        var deleteResponse = await client.DeleteAsync($"{Route}/{created.Id}");

        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);
    }

    private async Task<AircraftResponseDto> CreateAircraftAsync(HttpClient client)
    {
        var payload = new AircraftCreateDto
        {
            RegistrationNumber = $"LZ-{Guid.NewGuid().ToString("N")[..5].ToUpper()}",
            ModelName = "Boeing 737-800",
            TotalFlightHours = 22150.0,
            ManufactureYear = 2012,
            LastInspectionDate = new DateTime(2026, 10, 1, 0, 0, 0, DateTimeKind.Utc),
            IsAirWorthy = true
        };

        var response = await client.PostAsJsonAsync(Route, payload);
        response.EnsureSuccessStatusCode();

        var created = await response.Content.ReadFromJsonAsync<AircraftResponseDto>();
        Assert.NotNull(created);

        return created;
    }
}
