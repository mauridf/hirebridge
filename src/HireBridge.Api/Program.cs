var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapGet("/health/live", () => Results.Ok(new { status = "Healthy", check = "live" }))
   .WithName("HealthLive")
   .WithTags("Health");

app.MapGet("/health/ready", () => Results.Ok(new { status = "Healthy", check = "ready" }))
   .WithName("HealthReady")
   .WithTags("Health");

app.Run();
