using Microsoft.Playwright;
using Microsoft.Playwright.NUnit;
using NUnit.Framework;

namespace PackageDeliveryStatus.UiTests;

[TestFixture]
public class PackageDeliveryStatusTests : PageTest
{
    private const string TrackingInput = "#tracking-input";
    private const string TrackButton = "#track-btn";
    private const string ResultContainer = "#result-container";
    private const string ResultTrackingNum = "#result-tracking-num";
    private const string ResultStatusBadge = "#result-status-badge";
    private const string ErrorContainer = "#error-container";
    private const string ErrorMessage = "#error-message";
    private const string LoadingIndicator = "#loading-indicator";

    private const string FormatMessage = "Tracking number format must be PKG-1234.";

    // Counts every call to TrackerService.getPackageStatus. The service script assigns
    // window.TrackerService after this init script runs, so the wrap happens in a setter.
    private const string CountLookupsScript = @"
        (() => {
            window.__lookupCalls = 0;
            let service;
            Object.defineProperty(window, 'TrackerService', {
                configurable: true,
                get() { return service; },
                set(value) {
                    const original = value.getPackageStatus;
                    value.getPackageStatus = function () {
                        window.__lookupCalls++;
                        return original.apply(this, arguments);
                    };
                    service = value;
                }
            });
        })();";

    private static string AppUrl => new Uri(Path.Combine(FindRepoRoot(), "src", "index.html")).AbsoluteUri;

    private static string FindRepoRoot()
    {
        var dir = new DirectoryInfo(TestContext.CurrentContext.TestDirectory);
        while (dir != null && !File.Exists(Path.Combine(dir.FullName, "src", "index.html")))
        {
            dir = dir.Parent;
        }
        return dir?.FullName ?? throw new DirectoryNotFoundException("Could not find src/index.html above the test directory.");
    }

    [SetUp]
    public async Task OpenPage()
    {
        // Background: Given I open the Package Delivery Status page
        await Page.AddInitScriptAsync(CountLookupsScript);
        await Page.GotoAsync(AppUrl);
    }

    private async Task Track(string value)
    {
        await Page.FillAsync(TrackingInput, value);
        await Page.ClickAsync(TrackButton);
    }

    private async Task AssertResult(string trackingNumber, string status)
    {
        await Expect(Page.Locator(ResultContainer)).ToBeVisibleAsync();
        await Expect(Page.Locator(ResultTrackingNum)).ToHaveTextAsync(trackingNumber);
        await Expect(Page.Locator(ResultStatusBadge)).ToHaveTextAsync(status);
    }

    private async Task AssertError(string message)
    {
        await Expect(Page.Locator(ErrorContainer)).ToBeVisibleAsync();
        await Expect(Page.Locator(ErrorMessage)).ToHaveTextAsync(message);
    }

    private Task<int> LookupCalls() => Page.EvaluateAsync<int>("window.__lookupCalls");

    // Scenario: PKG-1001 shows Order Received
    [Test]
    public async Task PKG_1001_Shows_OrderReceived()
    {
        await Track("PKG-1001");
        await AssertResult("PKG-1001", "Order Received");
    }

    // Scenario: PKG-1002 shows In Transit
    [Test]
    public async Task PKG_1002_Shows_InTransit()
    {
        await Track("PKG-1002");
        await AssertResult("PKG-1002", "In Transit");
    }

    // Scenario: PKG-1003 shows Out for Delivery
    [Test]
    public async Task PKG_1003_Shows_OutForDelivery()
    {
        await Track("PKG-1003");
        await AssertResult("PKG-1003", "Out for Delivery");
    }

    // Scenario: PKG-1004 shows Delivered
    [Test]
    public async Task PKG_1004_Shows_Delivered()
    {
        await Track("PKG-1004");
        await AssertResult("PKG-1004", "Delivered");
    }

    // Scenario: Lowercase and padded input is accepted
    [Test]
    public async Task Lowercase_And_Padded_Input_Is_Accepted()
    {
        await Track("  pkg-1001  ");
        await AssertResult("PKG-1001", "Order Received");
    }

    // Scenario: Empty input shows required message
    [Test]
    public async Task Empty_Input_Shows_Required_Message()
    {
        await Track("");
        await AssertError("Please enter a tracking number.");
    }

    // Scenario: Wrong format UNKNOWN-999 shows format message
    [Test]
    public async Task WrongFormat_UNKNOWN_999_Shows_Format_Message()
    {
        await Track("UNKNOWN-999");
        await AssertError(FormatMessage);
    }

    // Scenario: Wrong format PKG-12 shows format message
    [Test]
    public async Task WrongFormat_PKG_12_Shows_Format_Message()
    {
        await Track("PKG-12");
        await AssertError(FormatMessage);
    }

    // Scenario: Well-formed unknown number shows not found message
    [Test]
    public async Task Unknown_WellFormed_PKG_9999_Shows_NotFound()
    {
        await Track("PKG-9999");
        await AssertError("Package not found. Please check the tracking number.");
    }

    // Scenario: Loading state disables controls and shows Looking up…
    [Test]
    public async Task Loading_State_Shows_LookingUp_And_Disables_Controls()
    {
        await Track("PKG-1002");

        await Expect(Page.Locator(LoadingIndicator)).ToBeVisibleAsync();
        await Expect(Page.Locator(LoadingIndicator)).ToHaveTextAsync("Looking up…");
        await Expect(Page.Locator(TrackingInput)).ToBeDisabledAsync();
        await Expect(Page.Locator(TrackButton)).ToBeDisabledAsync();

        await Expect(Page.Locator(LoadingIndicator)).ToBeHiddenAsync();
        await Expect(Page.Locator(TrackingInput)).ToBeEnabledAsync();
        await Expect(Page.Locator(TrackButton)).ToBeEnabledAsync();
        await AssertResult("PKG-1002", "In Transit");
    }

    // Scenario: Two quick submits cause only one lookup
    [Test]
    public async Task Double_Submit_Only_One_Lookup_Runs()
    {
        await Page.FillAsync(TrackingInput, "PKG-1003");

        // requestSubmit() bypasses the disabled Track button, so this exercises the
        // in-progress guard in the submit handler. Both calls run in the same task.
        await Page.EvaluateAsync(@"() => {
            const form = document.getElementById('tracking-form');
            form.requestSubmit();
            form.requestSubmit();
        }");

        await Expect(Page.Locator(LoadingIndicator)).ToBeVisibleAsync();
        await AssertResult("PKG-1003", "Out for Delivery");
        await Expect(Page.Locator(LoadingIndicator)).ToBeHiddenAsync();

        Assert.That(await LookupCalls(), Is.EqualTo(1), "TrackerService.getPackageStatus should be called exactly once.");
    }
}
