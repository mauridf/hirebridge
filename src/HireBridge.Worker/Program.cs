using HireBridge.Infrastructure.Configuration;
using HireBridge.Worker;
using HireBridge.Worker.Jobs;

DotEnvLoader.Load();

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddHostedService<WorkerPlaceholder>();
builder.Services.AddHostedService<SlaOverdueJob>();
builder.Services.AddHostedService<ExpireOffersJob>();

var host = builder.Build();

host.Run();
