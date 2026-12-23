#engine v8
#feature-id Utilities > Dads Autoprocessor
#feature-info Splits RGB channels, identifies the dominant channel and applies LinearFit, GradientCorrection and ABE.

// Dad's Autoprocessor 1.0.0 - public release candidate.
// Requires PixInsight 1.9.6 build 1723 or newer with the official solver library.
// Use the installed standalone ImageSolver engine, not redistributed solver files.
#define SETTINGS_MODULE "ImageSolver"
#include <pjsr/astrometry/ImageSolverEngine.js>

CoreApplication.ensureMinimumVersion(1, 9, 6);

var runRGBBalancing = true;
var runSPCCAutomatically = false;
var runSCNR = true;
var runGradientCorrection = true;
// 0 = full processing, 1 = RGB only, 2 = stars-only stretch and AutoSTF reset
var stopStage = 0;

// Star mask stretch strength
var starStretchStrength = 0.40;

// Overall colour saturation
var overallSaturation = 0;

// Overall brightness multiplier (1.00 = unchanged)
var overallBrightness = 1.0;

// Multiscale Adaptive Stretch settings
var masTargetBackground = 0.080;
var masAggressiveness = 0.95;

function showMainDialog()
{
    var dialog = new Dialog;

    dialog.windowTitle = "Dad's Autoprocessor";

    dialog.sizer = new VerticalSizer;
    dialog.sizer.margin = 15;
    dialog.sizer.spacing = 10;

    var title = new Label(dialog);
    title.text = "Dad's Autoprocessor";
    title.styleSheet = "font-size: 16pt; font-weight: bold;";

    var description = new Label(dialog);

    description.text =
        "Automated RGB astrophotography processing.\n\n" +
        "Requires:\n" +
        "- BlurXterminator\n" +
        "- NoiseXterminator\n" +
        "- StarNet2\n"

    var stopLabel = new Label(dialog);
    stopLabel.text = "Stop processing after:";
    var stopSelector = new ComboBox(dialog);
    stopSelector.addItem("Full processing (default)");
    stopSelector.addItem("RGB split, LinearFit and recombination");
    stopSelector.addItem("Stars-only stretch and AutoSTF reset");
    stopSelector.currentItem = 0;
    stopSelector.toolTip = "RGB-only stop requires RGB balancing. Stars-only stretch and AutoSTF reset stop leaves the stars and starless images open before MAS.";

    // RGB CHANNEL BALANCING CHECKBOX

    var rgbCheckBox = new CheckBox(dialog);

    rgbCheckBox.text = "Extract RGB channels and apply LinearFit";
    rgbCheckBox.checked = true;

    rgbCheckBox.toolTip =
        "Unchecked: Skip RGB extraction and LinearFit. " +
        "Start directly with ABE.";

    // OPTIONAL GRADIENT CORRECTION
    var gradientCheckBox = new CheckBox(dialog);
    gradientCheckBox.text = "Run Gradient Correction";
    gradientCheckBox.checked = true;
    gradientCheckBox.toolTip = "Unchecked: Skip Gradient Correction (ABE still runs).";

    // OPTIONAL SPCC AFTER A SUCCESSFUL PLATE SOLVE
    var spccCheckBox = new CheckBox(dialog);

// OPTIONAL SCNR GREEN NOISE REDUCTION

var scnrCheckBox = new CheckBox(dialog);

scnrCheckBox.text = "Run SCNR green noise reduction";
scnrCheckBox.checked = true;

scnrCheckBox.toolTip =
    "Unchecked: Skip SCNR green noise reduction.";

    spccCheckBox.text = "Run SPCC automatically after ImageSolver";
    spccCheckBox.checked = true;
    spccCheckBox.toolTip =
        "Uses your own saved SPCC process instance. Before running, load or create " +
        "an SPCC process icon in the PixInsight workspace and set its Identifier to SPCC. " +
        "SPCC is skipped if ImageSolver is cancelled, fails, or the SPCC icon is unavailable.";

// STAR MASK STRETCH SLIDER

var starStretchLabel = new Label(dialog);

starStretchLabel.text = "Stars-only stretch strength: 0.30";

var starStretchSlider = new Slider(dialog);

starStretchSlider.minValue = 5;
starStretchSlider.maxValue = 100;
starStretchSlider.value = 30;

starStretchSlider.toolTip =
    "Adjusts the strength of the stretch applied to the stars-only image.";

starStretchSlider.onValueUpdated = function(value)
{
    starStretchLabel.text =
        "Stars-only stretch strength: " +
        (value / 100).toFixed(2);
};

// Overall colour saturation slider

var saturationLabel = new Label(dialog);
saturationLabel.text = "Overall colour saturation: 0";

var saturationSlider = new Slider(dialog);

saturationSlider.minValue = 0;
saturationSlider.maxValue = 200;
saturationSlider.value = 100;

saturationSlider.toolTip =
    "Left: reduce saturation. Centre: unchanged. Right: increase saturation.";

saturationSlider.onValueUpdated = function(value)
{
    var adjustment = value - 100;

    saturationLabel.text =
        "Overall colour saturation: " + adjustment;
};


// Overall brightness slider
var brightnessLabel = new Label(dialog);
brightnessLabel.text = "Overall brightness: 1.00";
var brightnessSlider = new Slider(dialog);
brightnessSlider.minValue = 50;
brightnessSlider.maxValue = 150;
brightnessSlider.value = 100;
brightnessSlider.toolTip = "Final image brightness multiplier. 1.00 = unchanged; lower darkens, higher brightens. Highlights may clip.";
brightnessSlider.onValueUpdated = function(value)
{
    brightnessLabel.text = "Overall brightness: " + (value / 100).toFixed(2);
};

// MULTISCALE ADAPTIVE STRETCH TARGET BACKGROUND

var masBackgroundLabel = new Label(dialog);
masBackgroundLabel.text = "MAS target background: 0.080";

var masBackgroundSlider = new Slider(dialog);
masBackgroundSlider.minValue = 20;
masBackgroundSlider.maxValue = 200;
masBackgroundSlider.value = 80;

masBackgroundSlider.toolTip =
    "Controls the target background brightness for Multiscale Adaptive Stretch.";

masBackgroundSlider.onValueUpdated = function(value)
{
    masBackgroundLabel.text =
        "MAS target background: " +
        (value / 1000).toFixed(3);
};

// MULTISCALE ADAPTIVE STRETCH AGGRESSIVENESS

var masAggressivenessLabel = new Label(dialog);
masAggressivenessLabel.text = "MAS aggressiveness: 0.95";

var masAggressivenessSlider = new Slider(dialog);
masAggressivenessSlider.minValue = 10;
masAggressivenessSlider.maxValue = 100;
masAggressivenessSlider.value = 95;

masAggressivenessSlider.toolTip =
    "Controls the aggressiveness of Multiscale Adaptive Stretch.";

masAggressivenessSlider.onValueUpdated = function(value)
{
    masAggressivenessLabel.text =
        "MAS aggressiveness: " +
        (value / 100).toFixed(2);
};



    var startButton = new PushButton(dialog);

    startButton.text = "START PROCESSING";
    startButton.defaultButton = true;

    startButton.onClick = function()
    {
        dialog.ok();
    };

    var cancelButton = new PushButton(dialog);

    cancelButton.text = "CANCEL";

    cancelButton.onClick = function()
    {
        dialog.cancel();
    };

    // Live processing plan, shown beside the existing controls.
    var controlsSizer = new VerticalSizer;
    controlsSizer.spacing = 10;
    var planLabel = new Label(dialog);
    planLabel.text = "Processing plan";
    planLabel.styleSheet = "font-weight: bold;";
    var planBox = new TextBox(dialog);
    planBox.readOnly = true;
    planBox.setMinWidth(440);
    planBox.styleSheet = "font-family: sans-serif; font-size: 10pt; padding: 8px;";
    planBox.setMinHeight(420);
    planBox.toolTip = "Updates when a processing option changes.";

    function updateProcessingPlan()
    {
        var stage = stopSelector.currentItem;
        var lines = ["WILL RUN", "--------------------------------", ""];
        var skipped = [];
        function step(name, enabled) {
            if (enabled) lines.push("• " + name);
            else skipped.push("• " + name);
        }
        step("RGB split / LinearFit / recombine", rgbCheckBox.checked);
        step("ABE and independent RGB AutoSTF", stage != 1);
        step("Gradient correction", stage != 1 && gradientCheckBox.checked);
        var full = stage == 0;
        var throughStars = stage != 1;
        step("Initial BlurXTerminator", throughStars);
        step("ImageSolver", throughStars);
        step("SPCC (requires solve and SPCC icon)", throughStars && spccCheckBox.checked);
        step("StarNet2 star removal", throughStars);
        step("Stars-only stretch", throughStars);
        step("Reset AutoSTF", throughStars);
        step("Multiscale Adaptive Stretch", full);
        step("NoiseXTerminator", full);
        step("Final BlurXTerminator sharpening", full);
        step("Star and starless recombination", full);
        step("Final NoiseXTerminator", full);
        step("SCNR green reduction", full && scnrCheckBox.checked);
        lines.push("", "SKIPPED", "--------------------------------", "");
        if (skipped.length) lines = lines.concat(skipped);
        else lines.push("None");
        lines.push("", "STOP POINT", "--------------------------------",  ["Full processing", "RGB split / LinearFit / recombine", "Stars-only stretch and AutoSTF reset"][stage]);
        if (stage == 1 && !rgbCheckBox.checked)
            lines.push("WARNING: Enable the selected stop stage.");
        planBox.text = lines.join("\n");
    }
    stopSelector.onItemSelected = function() { updateProcessingPlan(); };
    rgbCheckBox.onCheck = function() { updateProcessingPlan(); };
    spccCheckBox.onCheck = function() { updateProcessingPlan(); };
    scnrCheckBox.onCheck = function() { updateProcessingPlan(); };
    gradientCheckBox.onCheck = function() { updateProcessingPlan(); };
    brightnessSlider.onValueUpdated = function(value) {
        brightnessLabel.text = "Overall brightness: " + (value / 100).toFixed(2);
        updateProcessingPlan();
    };

    controlsSizer.add(title);
controlsSizer.add(description);
controlsSizer.addSpacing(10);

controlsSizer.add(stopLabel);
controlsSizer.add(stopSelector);
controlsSizer.addSpacing(10);
controlsSizer.add(rgbCheckBox);
controlsSizer.add(spccCheckBox);
controlsSizer.add(scnrCheckBox);
controlsSizer.add(gradientCheckBox);

controlsSizer.addSpacing(10);
controlsSizer.add(starStretchLabel);
controlsSizer.add(starStretchSlider);
controlsSizer.addSpacing(10);

controlsSizer.add(masBackgroundLabel);
controlsSizer.add(masBackgroundSlider);

controlsSizer.addSpacing(10);

controlsSizer.add(masAggressivenessLabel);
controlsSizer.add(masAggressivenessSlider);

controlsSizer.addSpacing(10);

controlsSizer.add(saturationLabel);
controlsSizer.add(saturationSlider);
controlsSizer.addSpacing(10);
controlsSizer.add(brightnessLabel);
controlsSizer.add(brightnessSlider);

controlsSizer.addSpacing(10);
controlsSizer.add(startButton);
controlsSizer.add(cancelButton);


    var planSizer = new VerticalSizer;
    planSizer.spacing = 6;
    planSizer.add(planLabel);
    planSizer.add(planBox, 100);
    var mainRow = new HorizontalSizer;
    mainRow.spacing = 18;
    mainRow.add(controlsSizer, 55);
    mainRow.add(planSizer, 45);
    dialog.sizer.add(mainRow);
    updateProcessingPlan();

    dialog.adjustToContents();

    var accepted = dialog.execute();

    if (accepted)
{
    stopStage = stopSelector.currentItem;
    if (stopStage == 1 && !rgbCheckBox.checked)
    {
        (new MessageBox("Enable the selected processing stage, or choose another stop point.", "Dad's Autoprocessor", StdIcon_Warning, StdButton_Ok)).execute();
        return false;
    }
    runGradientCorrection = gradientCheckBox.checked;
    runRGBBalancing = rgbCheckBox.checked;
    runSPCCAutomatically = spccCheckBox.checked;
runSCNR = scnrCheckBox.checked;


    starStretchStrength =
        starStretchSlider.value / 100;

overallSaturation = saturationSlider.value - 100;
overallBrightness = brightnessSlider.value / 100;

masTargetBackground =
    masBackgroundSlider.value / 1000;

masAggressiveness =
    masAggressivenessSlider.value / 100;
}

return accepted;
}

// The completion report is separate from the live processing plan.
// Only record success after a process returns without an error.
function ProcessingReport()
{
    this.started = new Date();
    this.image = "(no image selected)";
    this.output = "";
    this.outcome = "Stopped before completion";
    this.error = "";
    this.current = null;
    this.entries = [];
    var rgb = runRGBBalancing;
    var throughStars = stopStage != 1;
    var full = stopStage == 0;
    var stopReason = "Outside the requested stopping point";
    var add = function(id, name, enabled, reason)
    {
        this.entries.push({id: id, name: name,
            status: enabled ? "PENDING" : "SKIPPED",
            settings: "", notes: enabled ? [] : [reason]});
    }.bind(this);
    add("extract", "RGB channel extraction", rgb, "RGB balancing disabled");
    add("linearfit", "LinearFit", rgb, "RGB balancing disabled");
    add("rgb", "RGB recombination (ChannelCombination)", rgb, "RGB balancing disabled");
    add("abe", "Automatic Background Extraction (ABE)", throughStars, stopReason);
    add("stf", "Independent RGB AutoSTF", throughStars, stopReason);
    add("gradient", "GradientCorrection", throughStars && runGradientCorrection,
        throughStars ? "Gradient Correction disabled" : stopReason);
    add("bxt1", "Initial BlurXTerminator (correction only)", throughStars, stopReason);
    add("solve", "ImageSolver", throughStars, stopReason);
    add("spcc", "SPCC", throughStars && runSPCCAutomatically,
        throughStars ? "Automatic SPCC disabled" : stopReason);
    add("starnet", "StarNet2 star removal", throughStars, stopReason);
    add("stretch", "Stars-only HistogramTransformation", throughStars, stopReason);
    add("reset", "Reset AutoSTF", throughStars, stopReason);
    add("mas", "Multiscale Adaptive Stretch", full, stopReason);
    add("nxt1", "NoiseXTerminator (starless)", full, stopReason);
    add("bxt2", "Final BlurXTerminator (sharpening)", full, stopReason);
    add("combine", "Star + starless recombination (PixelMath)", full, stopReason);
    add("nxt2", "Final NoiseXTerminator", full, stopReason);
    add("scnr", "SCNR green noise reduction", full && runSCNR,
        full ? "SCNR disabled" : stopReason);
    add("sat", "Overall colour saturation", full, stopReason);
    add("brightness", "Overall brightness", full && overallBrightness != 1.0,
        full ? "Brightness multiplier is 1.00 (unchanged)" : stopReason);
}

ProcessingReport.prototype.entry = function(id)
{
    for (var i = 0; i < this.entries.length; ++i)
        if (this.entries[i].id == id)
            return this.entries[i];
    throw new Error("Unknown report entry: " + id);
};

ProcessingReport.prototype.begin = function(id, settings)
{
    this.current = this.entry(id);
    this.current.status = "RUNNING";
    this.current.settings = settings || "";
    this.current.notes = [];
};

ProcessingReport.prototype.note = function(text)
{
    if (this.current != null)
        this.current.notes.push(String(text));
};

ProcessingReport.prototype.check = function(result)
{
    if (result === false)
        throw new Error("Process returned an unsuccessful execution result.");
    return result;
};

ProcessingReport.prototype.ok = function()
{
    if (this.current != null)
        this.current.status = "SUCCEEDED";
    this.current = null;
};

ProcessingReport.prototype.fail = function(reason)
{
    if (this.current != null)
    {
        this.current.status = "FAILED";
        this.current.notes.push(String(reason));
    }
    this.current = null;
};

ProcessingReport.prototype.skip = function(id, reason)
{
    var entry = this.entry(id);
    entry.status = "SKIPPED";
    entry.notes = [String(reason)];
    if (this.current == entry)
        this.current = null;
};

ProcessingReport.prototype.render = function()
{
    var stopNames = ["Full processing", "RGB split, LinearFit and recombination",
        "Stars-only stretch and AutoSTF reset"];
    var counts = {SUCCEEDED: 0, FAILED: 0, SKIPPED: 0};
    var details = [];
    var adjustmentErrors = [];
    var processNumber = 0;
    for (var i = 0; i < this.entries.length; ++i)
    {
        var entry = this.entries[i];
        var status = entry.status;
        var notes = entry.notes.slice();
        if (status == "PENDING")
        {
            status = "SKIPPED";
            notes.push("Not reached before processing stopped");
        }
        else if (status == "RUNNING")
        {
            status = "FAILED";
            notes.push("Did not complete");
        }
        // User-defined finishing adjustments are recorded in Selected Settings,
        // not listed or counted as automated process results.
        if (entry.id == "sat" || entry.id == "brightness")
        {
            if (status == "FAILED")
                adjustmentErrors.push(entry.name + ": " + notes.join("; "));
            continue;
        }
        ++counts[status];
        details.push((++processNumber) + ". " + entry.name + " [" + status + "]");
        if (entry.settings.length)
            details.push("    Settings: " + entry.settings);
        for (var j = 0; j < notes.length; ++j)
            details.push("    " + notes[j]);
        details.push("");
    }
    var outcome = this.outcome;
    if (counts.FAILED > 0 && !this.error &&
        (outcome == "Full processing completed" || outcome.indexOf("Stopped after") == 0))
        outcome += " (with failed steps - see below)";
    var lines = [
        "DAD'S AUTOPROCESSOR - PROCESSING SUMMARY",
        "================================================",
        "Started: " + this.started.toLocaleString(),
        "Elapsed: " + ((new Date() - this.started) / 1000).toFixed(1) + " seconds",
        "Original image: " + this.image,
        "Requested stop: " + stopNames[stopStage],
        "Result: " + outcome,
        "Latest identified processing output: " + (this.output || "(not recorded)"),
        "Succeeded: " + counts.SUCCEEDED + "    Failed: " + counts.FAILED + "    Skipped: " + counts.SKIPPED,
        ""
    ];
    if (this.error)
        lines.push("Error: " + this.error, "");
    for (var k = 0; k < adjustmentErrors.length; ++k)
        lines.push("User adjustment error: " + adjustmentErrors[k], "");
    lines = lines.concat([
        "SELECTED SETTINGS (including those not used)",
        "------------------------------------------------",
        "RGB balancing: " + (runRGBBalancing ? "On" : "Off"),
        "Gradient Correction: " + (runGradientCorrection ? "On" : "Off"),
        "Automatic SPCC: " + (runSPCCAutomatically ? "On" : "Off"),
        "SCNR: " + (runSCNR ? "On" : "Off"),
        "Stars-only stretch strength: " + starStretchStrength.toFixed(2),
        "MAS target background: " + masTargetBackground.toFixed(3),
        "MAS aggressiveness: " + masAggressiveness.toFixed(2),
        "Overall colour saturation slider: " + overallSaturation,
        "Overall brightness multiplier: " + overallBrightness.toFixed(2),
        "",
        "PROCESS RESULTS (in processing order)",
        "------------------------------------------------",
        ""
    ]).concat(details);
    lines.push("Notes: Success means execution finished without a reported error;",
        "it does not assess image quality. Only explicitly configured settings",
        "and available runtime values are logged. Other parameters use process",
        "defaults or the existing ImageSolver/SPCC configuration.");
    return lines.join("\n");
};

function showProcessingSummary(report)
{
    var dialog = new Dialog;
    dialog.windowTitle = "Dad's Autoprocessor - Processing Summary";
    var heading = new Label(dialog);
    heading.text = "Processing summary";
    heading.styleSheet = "font-size: 14pt; font-weight: bold;";
    var reportText = report.render();
    var reportLines = reportText.split("\n");
    function reportLine(prefix)
    {
        for (var i = 0; i < reportLines.length; ++i)
            if (reportLines[i].indexOf(prefix) == 0)
                return reportLines[i];
        return "";
    }

    // Keep the most useful report information visible, independent of scrolling.
    var overview = new Label(dialog);
    overview.text = [
        reportLine("Result:"),
        reportLine("Succeeded:") + "    |    " + reportLine("Elapsed:"),
        "RGB balancing: " + (runRGBBalancing ? "On" : "Off") +
            "    |    Gradient Correction: " + (runGradientCorrection ? "On" : "Off") +
            "    |    SPCC: " + (runSPCCAutomatically ? "On" : "Off") +
            "    |    SCNR: " + (runSCNR ? "On" : "Off"),
        "Stars stretch: " + starStretchStrength.toFixed(2) +
            "    |    MAS background: " + masTargetBackground.toFixed(3) +
            "    |    MAS aggressiveness: " + masAggressiveness.toFixed(2),
        "Colour saturation: " + overallSaturation +
            "    |    Brightness: " + overallBrightness.toFixed(2)
    ].join("\n");
    overview.wordWrapping = true;
    overview.styleSheet = "font-size: 10pt; padding: 6px;";

    var instructions = new Label(dialog);
    instructions.text = "Click inside the report, then press Ctrl+A and Ctrl+C to copy it.\nCtrl+Home returns to the top (macOS: Command+A / Command+C to copy).";
    var summary = new TextBox(dialog);
    summary.readOnly = true;
    summary.setMinWidth(680);
    summary.setMinHeight(380);
    summary.styleSheet = "font-family: sans-serif; font-size: 10pt; padding: 8px;";
    summary.text = reportText;

    // Not all PixInsight builds expose the same TextBox navigation API.
    // Reset the caret and vertical scroll where the installed API permits it.
    function showReportFromTop()
    {
        try
        {
            if (typeof summary.setFocus == "function")
                summary.setFocus();
        }
        catch (e) {}
        try
        {
            if (typeof summary.setSelection == "function")
                summary.setSelection(0, 0);
        }
        catch (e) {}
        try
        {
            if (typeof summary.setCursorPosition == "function")
                summary.setCursorPosition(0);
            else if (typeof summary.cursorPosition == "number")
                summary.cursorPosition = 0;
        }
        catch (e) {}
        try
        {
            if (typeof summary.setCaretPosition == "function")
                summary.setCaretPosition(0);
            else if (typeof summary.caretPosition == "number")
                summary.caretPosition = 0;
        }
        catch (e) {}
        try
        {
            if (typeof summary.scrollToTop == "function")
                summary.scrollToTop();
            else if (typeof summary.verticalScrollPosition == "number")
                summary.verticalScrollPosition = 0;
        }
        catch (e) {}
    }
    var closeButton = new PushButton(dialog);
    closeButton.text = "CLOSE";
    closeButton.defaultButton = true;
    closeButton.onClick = function() { dialog.ok(); };
    var buttonRow = new HorizontalSizer;
    buttonRow.addStretch();
    buttonRow.add(closeButton);
    dialog.sizer = new VerticalSizer;
    dialog.sizer.margin = 14;
    dialog.sizer.spacing = 8;
    dialog.sizer.add(heading);
    dialog.sizer.add(overview);
    dialog.sizer.add(instructions);
    dialog.sizer.add(summary, 100);
    dialog.sizer.add(buttonRow);
    dialog.adjustToContents();
    // Try once after constructing the report and again when it becomes visible.
    showReportFromTop();
    dialog.onShow = function() { showReportFromTop(); };
    dialog.execute();
}

function main(report)
{
    Console.show();

    var sourceWindow = ImageWindow.activeWindow;

    if (sourceWindow.isNull)
    {
        throw new Error("No active image.");
    }

    report.image = sourceWindow.mainView.id;
    var sourceImage = sourceWindow.mainView.image;

    if (sourceImage.numberOfChannels != 3)
    {
        throw new Error("Please select an RGB image.");
    }

    var baseName = sourceWindow.mainView.id;
    var channelNames = ["R", "G", "B"];
    var channelValues = [];
    var channelViews = [];
    var channelWindows = [];

    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("          RGB CHANNEL ANALYSIS");
    Console.writeln("==========================================");

    var outputWindow = null;
    if (runRGBBalancing)
{
    report.begin("extract", "RGB channels; reference selected by highest mean");

    // STEP 1: Extract RGB channels

    Console.writeln("");
    Console.writeln("[1/16] Extracting RGB channels...");

    for (var c = 0; c < 3; ++c)
    {
        var channelImage = new Image();

        sourceImage.selectedChannel = c;
        channelImage.assign(sourceImage);

        var mean = channelImage.mean();

        channelValues.push(mean);

        var newWindow = new ImageWindow(
            sourceImage.width,
            sourceImage.height,
            1
        );

        newWindow.mainView.id = baseName + "_" + channelNames[c];

        newWindow.mainView.beginProcess();
        newWindow.mainView.image.assign(channelImage);
        newWindow.mainView.endProcess();

        newWindow.show();

        channelViews.push(newWindow.mainView);
        channelWindows.push(newWindow);

        Console.writeln(
            "  " + channelNames[c] + " channel average: " +
            mean.toFixed(6)
        );
    }

    sourceImage.resetSelections();
    report.note("RGB channel means: " + channelValues.map(function(v) { return v.toFixed(6); }).join(", "));
    report.ok();
    Console.writeln("RGB channel extraction completed.");

    // STEP 2: Identify dominant channel

    var dominant = 0;

    for (var i = 1; i < 3; ++i)
    {
        if (channelValues[i] > channelValues[dominant])
            dominant = i;
    }

    Console.writeln("");
    Console.writeln("------------------------------------------");
    Console.writeln(
        "  DOMINANT CHANNEL: " + channelNames[dominant]
    );
    Console.writeln("------------------------------------------");

    // STEP 3: Set dominant channel as LinearFit reference

    var referenceView = channelViews[dominant];
    report.begin("linearfit", "Reference: " + referenceView.id + " (" + channelNames[dominant] + "); other settings: process defaults");

    Console.writeln("");
    Console.writeln("[2/16] Starting LinearFit...");
    Console.writeln(
        "Reference channel: " + channelNames[dominant]
    );

    // STEP 4: Apply LinearFit to remaining channels

    for (var j = 0; j < 3; ++j)
    {
        if (j == dominant)
            continue;

        Console.writeln(
            "Applying LinearFit to " + channelNames[j] + "..."
        );

        var LF = new LinearFit();

        LF.referenceViewId = referenceView.id;

        report.check(LF.executeOn(channelViews[j]));
        report.note("Successfully fitted " + channelNames[j] + " channel");

        Console.writeln(
            channelNames[j] + " channel successfully fitted."
        );
    }

    report.ok();
    Console.writeln("LinearFit completed.");

    // STEP 5: Recombine the LinearFitted channels

    Console.writeln("");
    Console.writeln("[3/16] Recombining RGB channels...");

    report.begin("rgb", "Colour space: RGB; reference and two fitted channels");
    var CC = new ChannelCombination;

    CC.colorSpace = ChannelCombination.RGB;

    CC.channels = [
        [true, channelViews[0].id],
        [true, channelViews[1].id],
        [true, channelViews[2].id]
    ];

    report.check(CC.executeGlobal());
    outputWindow = ImageWindow.activeWindow;

if (outputWindow.isNull)
{
    throw new Error("RGB recombination failed.");
}



    if (outputWindow.isNull)
    {
        throw new Error("RGB recombination failed.");
    }

    outputWindow.mainView.id = baseName + "_RGB_Balanced";
    outputWindow.show();
    report.output = outputWindow.mainView.id;
    report.note("Output: " + report.output);
    report.ok();

    // Close temporary RGB channel windows

    for (var k = 0; k < channelWindows.length; ++k)
    {
        channelWindows[k].forceClose();
    }

    Console.writeln("Temporary RGB channel windows closed.");
    Console.writeln("RGB recombination successful.");

}
else
{
    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("       RGB BALANCING SKIPPED");
    Console.writeln("==========================================");

    outputWindow = sourceWindow;

    Console.writeln("Using original active RGB image.");
    Console.writeln("Starting directly with ABE...");
}


    Console.writeln("Output image: " + outputWindow.mainView.id);
    if (stopStage == 1)
    {
        outputWindow.show();
        report.outcome = "Stopped after RGB recombination (as requested)";
        Console.writeln("Stopped after RGB recombination.");
        return;
    }

    // STEP 6A: Automatic Background Extraction

    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("       AUTOMATIC BACKGROUND EXTRACTION");
    Console.writeln("==========================================");
    Console.writeln("Starting ABE...");

    var stfView = outputWindow.mainView;

    report.begin("abe", "Subtraction correction; replace target: no; discard background model: yes; other settings: process defaults");
    var ABE = new AutomaticBackgroundExtractor;

    // Subtraction correction
    ABE.targetCorrection = 1;

    // Generate a separate corrected image
    ABE.replaceTargetImage = false;

    // Discard background model
    ABE.discardBackgroundModel = true;

    report.check(ABE.executeOn(stfView));

    // Find the corrected ABE image

    var expectedABEId = outputWindow.mainView.id + "_ABE";
    var abeWindow = null;

    for (var w = 0; w < ImageWindow.windows.length; ++w)
    {
        var candidate = ImageWindow.windows[w];

        if (candidate.mainView.id == expectedABEId)
        {
            abeWindow = candidate;
            break;
        }
    }

    if (abeWindow == null)
    {
        throw new Error("Could not find corrected ABE image: " + expectedABEId);
    }

    // IMPORTANT:
    // Switch to the ABE-corrected image BEFORE calculating AutoSTF.

    stfView = abeWindow.mainView;
    report.output = stfView.id;
    report.note("Output: " + report.output);
    report.ok();

    Console.writeln("");
    Console.writeln("ABE completed successfully.");
    Console.writeln("Corrected image: " + stfView.id);
    Console.writeln(
        "Image channels: " + stfView.image.numberOfChannels
    );
    Console.writeln("Background model discarded.");

    // STEP 6B: Calculate independent RGB AutoSTF values

    Console.writeln("");
    Console.writeln("[4/16] Calculating independent RGB AutoSTF...");

    report.begin("stf", "Independent RGB; shadows clipping = -2.8; target background = 0.25");
    var stf = new ScreenTransferFunction;

    var shadowsClipping = -2.8;
    var targetBackground = 0.25;

    var stfValues = [];

    for (var c = 0; c < 3; ++c)
    {
        // Extract the current channel from the ABE-corrected image

        var channelImage = new Image();

        stfView.image.selectedChannel = c;
        channelImage.assign(stfView.image);

        // Calculate median and MAD

        var median = channelImage.median();
        var mad = channelImage.MAD();

        var sigma = 1.4826 * mad;

        // Calculate shadows clipping

        var shadows = Math.max(
            0,
            Math.min(1, median + shadowsClipping * sigma)
        );

        // Calculate midtones using the native AutoSTF approach

        var midtones = Math.mtf(
            targetBackground,
            median - shadows
        );

        Console.writeln(
            channelNames[c] +
            " | Median: " + median.toFixed(6) +
            " | MAD: " + mad.toFixed(6) +
            " | Shadows: " + shadows.toFixed(6) +
            " | Midtones: " + midtones.toFixed(6)
        );

        report.note(channelNames[c] + ": median = " + median.toFixed(6) + ", MAD = " + mad.toFixed(6) + ", shadows = " + shadows.toFixed(6) + ", midtones = " + midtones.toFixed(6));
        stfValues.push([
            shadows,
            1,
            midtones,
            0,
            1
        ]);
    }

    // Reset image selections

    stfView.image.resetSelections();

    // STEP 6C: Apply independent RGB AutoSTF

    stf.STF = [
        stfValues[0],
        stfValues[1],
        stfValues[2],
        [0, 1, 0.5, 0, 1]
    ];

    Console.writeln("");
    Console.writeln("Applying independent RGB AutoSTF...");
    Console.writeln("Target image: " + stfView.id);

    report.check(stf.executeOn(stfView));
    report.ok();

    // STEP 6D: Close only the intermediate RGB-balanced image created by this script

    Console.writeln("");
    Console.writeln("[5/16] Cleaning up temporary images...");

    var finalImageID = expectedABEId;

    if (runRGBBalancing && outputWindow.mainView.id != baseName &&
        outputWindow.mainView.id != finalImageID)
    {
        Console.writeln("Closing temporary image: " + outputWindow.mainView.id);
        outputWindow.forceClose();
    }
    Console.writeln("Original master and unrelated images retained.");

    // Make sure the final image is visible
    abeWindow.show();

    Console.writeln("Temporary image cleanup completed.");
    Console.writeln("Retained image: " + finalImageID);

    Console.writeln("Independent RGB AutoSTF applied.");
    Console.writeln("RGB balancing and background extraction completed.");

    // STEP 7: Processing complete

    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("       INITIAL PROCESSING COMPLETE");
    Console.writeln("==========================================");
    if (runRGBBalancing)
{
    Console.writeln(
        "Reference channel: " + channelNames[dominant]
    );

    Console.writeln("Other channels: LinearFit completed.");
}
else
{
    Console.writeln("RGB balancing: Skipped.");
}

Console.writeln("Background extraction: Completed.");
    Console.writeln("Background extraction: Completed.");
    Console.writeln("Independent RGB AutoSTF: Applied.");
    Console.writeln("==========================================");

    if (runGradientCorrection)
    {
        // STEP 10: FINAL GRADIENT CORRECTION

        Console.writeln("");
        Console.writeln("==========================================");
        Console.writeln("          GRADIENT CORRECTION");
        Console.writeln("==========================================");

        Console.writeln("Applying GradientCorrection...");
    
        report.begin("gradient", "Process defaults (no custom parameters set)");
        var GC = new GradientCorrection;

        report.check(GC.executeOn(abeWindow.mainView));
        report.ok();

        Console.writeln("GradientCorrection completed successfully.");

        abeWindow.show();

    }
    else
    {
        Console.writeln("Gradient Correction skipped.");
    }

    // STEP 11: BLURXTERMINATOR 2.7.0

    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("          BLURXTERMINATOR 2.7.0");
    Console.writeln("==========================================");

    Console.writeln("Starting BlurXTerminator...");

    report.begin("bxt1", "ML version = 4; sharpen stars = 0.30; star halos = 0.00; automatic nonstellar PSF = yes; nonstellar diameter = 0.0; sharpen nonstellar = 0.90; lunar/planetary = no; overlap = 0.20; correct only = yes");
    var BXT = new BlurXTerminator;

    // AI Model
    BXT.ml_version = 4;

    // Stellar Adjustments
    BXT.sharpen_stars = 0.30;
    BXT.adjust_star_halos = 0.00;

    // Nonstellar Adjustments
    BXT.auto_nonstellar_psf = true;
    BXT.nonstellar_diameter = 0.0;
    BXT.sharpen_nonstellar = 0.90;

    // Options: first pass performs PSF correction only, before star extraction.
    BXT.correct_only = true;
    BXT.lunar_planetary = false;

    // Additional Options
    BXT.overlap = 0.20;

    // Execute BlurXTerminator

    Console.writeln("Applying BlurXTerminator...");
    Console.writeln("AI Model: Latest (ML 4)");
    Console.writeln("Star sharpening: 0.30");
    Console.writeln("Star halo adjustment: 0.00");
    Console.writeln("Automatic PSF: Enabled");
    Console.writeln("Nonstellar sharpening: 0.90");

    report.check(BXT.executeOn(abeWindow.mainView));
    report.ok();

    Console.writeln("");
    Console.writeln("BlurXTerminator completed successfully.");

    abeWindow.show();

    // STEP 11B: RUN THE OFFICIAL PIXINSIGHT IMAGESOLVER
    // This uses PixInsight's installed ImageSolver engine, not a custom solver.

    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("          PIXINSIGHT IMAGESOLVER");
    Console.writeln("==========================================");
    Console.writeln("Starting the official ImageSolver engine...");

    var plateSolveSucceeded = false;
    report.begin("solve", "Official ImageSolver; non-interactive; existing solver settings and image metadata");

        try
    {
        var solverEngine = new ImageSolver;
        solverEngine.initialize(abeWindow, false);

        // Run ImageSolver without opening its dialog
        solverEngine.interactive = false;

        // These are optional metadata/configuration fields, not new settings.
        try
        {
            var solverMetadata = solverEngine.metadata;
            var solverConfig = solverEngine.solverCfg;
            var metaFields = ["ra", "dec", "resolution", "focal"];
            for (var m = 0; m < metaFields.length; ++m)
                if (solverMetadata[metaFields[m]] != null)
                    report.note("Input metadata " + metaFields[m] + ": " + solverMetadata[metaFields[m]]);
            var cfgFields = ["blindSolver", "catalogMode", "rbfType", "recursiveSplines"];
            for (var m = 0; m < cfgFields.length; ++m)
                if (solverConfig[cfgFields[m]] != null)
                    report.note("Solver configuration " + cfgFields[m] + ": " + solverConfig[cfgFields[m]]);
        }
        catch (reportMetadataError)
        {
            report.note("Detailed solver configuration unavailable.");
        }

        solverEngine.metadata.SaveParameters();
        solverEngine.solverCfg.SaveParameters();

        Console.writeln("Running PixInsight ImageSolver on: " + abeWindow.mainView.id);

        report.check(solverEngine.solveImage(abeWindow));
        report.ok();

        plateSolveSucceeded = true;

        Console.writeln("PixInsight ImageSolver completed successfully.");
    }
    catch (solverError)
    {
        report.fail(solverError);
        Console.writeln("WARNING: ImageSolver did not complete successfully.");
        Console.writeln("Reason: " + solverError);
        Console.writeln("Continuing with the processing workflow.");
    }
    
    abeWindow.show();

    // STEP 11C: OPTIONAL SPCC USING THE USER'S OWN PROCESS ICON
    // The process icon must have the Identifier "SPCC". No default or
    // hard-coded camera/filter parameters are substituted if it is missing.
    if (runSPCCAutomatically)
    {
        Console.writeln("");
        Console.writeln("==========================================");
        Console.writeln("       SPECTROPHOTOMETRIC COLOR CALIBRATION");
        Console.writeln("==========================================");

        if (!plateSolveSucceeded)
        {
            report.skip("spcc", "ImageSolver did not complete successfully");
            Console.writeln("SPCC skipped: ImageSolver did not complete successfully.");
        }
        else
        {
            try
            {
                report.begin("spcc", "User-saved process icon: SPCC (uses its saved parameters)");
                var spccInstance = ProcessInstance.fromIcon("SPCC");

                if (!spccInstance || spccInstance.isNull ||
                    spccInstance.processId() != "SpectrophotometricColorCalibration")
                {
                    report.skip("spcc", "Saved SPCC icon not found or not a valid SPCC instance");
                    throw new Error(
                        "A SpectrophotometricColorCalibration process icon with Identifier 'SPCC' was not found."
                    );
                }

                Console.writeln("Applying the user's saved SPCC instance to: " + abeWindow.mainView.id);
                var spccResult = spccInstance.executeOn(abeWindow.mainView, false);

                if (spccResult === false)
                    throw new Error("SPCC reported an unsuccessful execution.");

                report.ok();
                Console.writeln("SPCC completed successfully using the saved 'SPCC' process icon.");
            }
            catch (spccError)
            {
                report.fail(spccError);
                Console.writeln("WARNING: SPCC was not applied.");
                Console.writeln("Reason: " + spccError);
                Console.writeln("Continuing with the processing workflow.");
            }
        }
    }

    // STEP 12: STARNET2 STAR REMOVAL

    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("             STARNET2 PROCESSING");
    Console.writeln("==========================================");

    Console.writeln("Starting StarNet2...");

    report.begin("starnet", "Default stride (256); mask = yes; unscreen = no; linear = yes; restore clipped pixels = yes; upsample = no; highlight protection = yes; shadows clipping = -2.80; target background = 0.25");
    var P = new StarNet2;

    // Stride: Use StarNet2 default (256)

    // Create Star Mask
    P.mask = true;

    P.unscreen = false;

    P.linear = true;

    P.restoreClippedPixels = true;

    P.upsample = false;

    P.highlightProtection = true;

    P.shadows_clipping = -2.80;

    P.target_background = 0.25;

    Console.writeln("Stride: Default (256)");
    Console.writeln("Create star mask: Enabled");
    Console.writeln("Unscreen: Disabled");
    Console.writeln("Linear data: Enabled");
    Console.writeln("Restore clipped pixels: Enabled");
    Console.writeln("Upsample: Disabled");
    Console.writeln("Highlight protection: Enabled");

    Console.writeln("");
    Console.writeln("Removing stars and generating star mask...");

    // STEP 13A: AUTOMATIC STAR MASK STRETCH

    // Record existing windows before StarNet2
    var windowsBeforeStarNet = [];

    for (var w = 0; w < ImageWindow.windows.length; ++w)
    {
        windowsBeforeStarNet.push(ImageWindow.windows[w]);
    }

    // Run StarNet2
    report.check(P.executeOn(abeWindow.mainView));

    // Locate newly generated star mask
    var starMaskWindow = null;

    for (var w = 0; w < ImageWindow.windows.length; ++w)
    {
        var candidate = ImageWindow.windows[w];
        var isNewWindow = true;

        for (var j = 0; j < windowsBeforeStarNet.length; ++j)
        {
            if (candidate == windowsBeforeStarNet[j])
            {
                isNewWindow = false;
                break;
            }
        }

        if (isNewWindow &&
            candidate.mainView.id.toLowerCase().indexOf("star_mask") >= 0)
        {
            starMaskWindow = candidate;
            break;
        }
    }

    if (starMaskWindow != null)
    {
        report.note("Star mask: " + starMaskWindow.mainView.id);
        report.ok();
    }
    else
    {
        report.fail("Expected star mask was not found.");
        report.skip("stretch", "Star mask unavailable");
    }

    // Apply automatic gentle stretch
    if (starMaskWindow != null)
    {
        Console.writeln("");
        Console.writeln("==========================================");
        Console.writeln("             STAR MASK STRETCH");
        Console.writeln("==========================================");

        report.begin("stretch", "Strength = " + starStretchStrength.toFixed(2));
        var starMaskImage = starMaskWindow.mainView.image;

        // Calculate image brightness
        var maskMean = starMaskImage.mean();
// Automatic starting stretch

var baseMidtones =
    0.15 + Math.min(0.05, maskMean * 0.20);

// Apply user-adjustable stretch strength

var maskMidtones =
    baseMidtones * (0.05 / Math.pow(starStretchStrength, 2));

maskMidtones = Math.max(
    0.001,
    Math.min(0.50, maskMidtones)
);

        Console.writeln("Star mask found: " + starMaskWindow.mainView.id);
        Console.writeln("Mean brightness: " + maskMean.toFixed(6));
        Console.writeln("Midtones: " + maskMidtones.toFixed(4));
	Console.writeln("Star stretch strength: " + starStretchStrength.toFixed(2));

        var maskHT = new HistogramTransformation;

        maskHT.H = [
            [0.00000, maskMidtones, 1.00000, 0.00000, 1.00000],
            [0.00000, maskMidtones, 1.00000, 0.00000, 1.00000],
            [0.00000, maskMidtones, 1.00000, 0.00000, 1.00000],
            [0.00000, maskMidtones, 1.00000, 0.00000, 1.00000]
        ];

        report.note("Mask mean = " + maskMean.toFixed(6) + "; applied midtones = " + maskMidtones.toFixed(6) + "; shadows = 0; highlights = 1");
        report.check(maskHT.executeOn(starMaskWindow.mainView));
        report.ok();

        starMaskWindow.show();

        Console.writeln("Star mask stretch completed successfully.");
    }
    else
    {
        Console.writeln("WARNING: Star mask window not found.");
        Console.writeln("Star mask stretch skipped.");
    }

    // STEP 13: RESET AUTOSTF

    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("              RESETTING AUTOSTF");
    Console.writeln("==========================================");

    report.begin("reset", "Neutral STF: shadows = 0; highlights = 1; midtones = 0.5; processing outputs only");
    var resetSTF = new ScreenTransferFunction;

    // Reset STF only on the two processing outputs.
    var resetWindows = [abeWindow, starMaskWindow];

    for (var w = 0; w < resetWindows.length; ++w)
    {
        var win = resetWindows[w];

        if (win == null || win.isNull || win.mainView.isNull)
            continue;

        // Reset screen stretch
        resetSTF.STF = [
            [0, 1, 0.5, 0, 1],
            [0, 1, 0.5, 0, 1],
            [0, 1, 0.5, 0, 1],
            [0, 1, 0.5, 0, 1]
        ];

        report.check(resetSTF.executeOn(win.mainView));
        report.note("Reset: " + win.mainView.id);

        Console.writeln(
            "STF reset: " + win.mainView.id
        );
    }

    report.ok();
    Console.writeln("AutoSTF reset on processing outputs.");

    if (stopStage == 2)
    {
        abeWindow.show();
        report.outcome = "Stopped after stars-only stretch and AutoSTF reset (as requested)";
        report.output = abeWindow.mainView.id;
        if (starMaskWindow != null)
        {
            starMaskWindow.show();
            report.output += " and " + starMaskWindow.mainView.id;
            Console.writeln("Stopped after stars-only stretch and AutoSTF reset. Stars and starless images retained.");
        }
        else
        {
            report.outcome = "Stopped before MAS; stars-only stretch was unavailable";
            Console.writeln("Stopped before MAS: stars-only stretch could not run because the star mask was not found.");
        }
        return;
    }


    if (starMaskWindow == null)
        throw new Error("Cannot complete full processing without a star mask.");

    // STEP 14: MULTISCALE ADAPTIVE STRETCH

    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("        MULTISCALE ADAPTIVE STRETCH");
    Console.writeln("==========================================");

    // Locate the starless image

    report.begin("mas", "Target background = " + masTargetBackground.toFixed(3) + "; aggressiveness = " + masAggressiveness.toFixed(2));
    var masterLight = null;

    for (var w = 0; w < ImageWindow.windows.length; ++w)
    {
        var candidate = ImageWindow.windows[w];

        if (candidate.mainView.id == finalImageID)
        {
            masterLight = candidate;
            break;
        }
    }

    if (masterLight == null)
    {
        throw new Error("Starless MasterLight image not found.");
    }

    // Apply MAS

    masterLight.show();

    var MAS = new MultiscaleAdaptiveStretch;

MAS.targetBackground = masTargetBackground;
MAS.aggressiveness = masAggressiveness;

Console.writeln(
    "Target background: " + masTargetBackground.toFixed(3)
);

Console.writeln(
    "Aggressiveness: " + masAggressiveness.toFixed(2)
);

    Console.writeln("Applying MAS to: " + masterLight.mainView.id);

    report.check(MAS.executeOn(masterLight.mainView));
    report.ok();

    Console.writeln("Multiscale Adaptive Stretch completed successfully.");

    masterLight.show();

    // STEP 15: NOISEXTERMINATOR 2.7.0

    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("             NOISEXTERMINATOR");
    Console.writeln("==========================================");

    // Target the starless MasterLight image
    var masterLight = abeWindow.mainView;

    Console.writeln(
        "Target image: " + masterLight.id
    );

    // Create NoiseXTerminator process
    report.begin("nxt1", "ML version = 0 (ML 3.1); denoise = 0.70; iterations = 2; colour separation = no; frequency separation = no");
    var NXT = new NoiseXTerminator;

    // AI Model: Latest ML 3.1
    NXT.ml_version = 0;

    // Separation options
    NXT.enable_color_separation = false;
    NXT.enable_frequency_separation = false;

    // Denoise settings
    NXT.denoise = 0.70;
    NXT.iterations = 2;

    Console.writeln("AI Model: Latest (ML 3.1)");
    Console.writeln("Color separation: Disabled");
    Console.writeln("Frequency separation: Disabled");
    Console.writeln("Denoise: 0.70");
    Console.writeln("Iterations: 2");

    Console.writeln("");
    Console.writeln("Applying NoiseXTerminator...");

    // Execute on starless image
    report.check(NXT.executeOn(masterLight));
    report.ok();

    Console.writeln("");
    Console.writeln("NoiseXTerminator completed successfully.");

    abeWindow.show();

    

// ==========================================
// STEP 16B: FULL BLURXTERMINATOR ON STARLESS IMAGE
// ==========================================

Console.writeln("");
Console.writeln("==========================================");
Console.writeln("     FINAL BLURXTERMINATOR SHARPENING");
Console.writeln("==========================================");

report.begin("bxt2", "ML version = 4; sharpen stars = 0.30; star halos = 0.00; automatic nonstellar PSF = yes; nonstellar diameter = 0.0; sharpen nonstellar = 0.90; lunar/planetary = no; overlap = 0.20; correct only = no");
var BXT_Final = new BlurXTerminator;
BXT_Final.ml_version = 4;
BXT_Final.sharpen_stars = 0.30;
BXT_Final.adjust_star_halos = 0.00;
BXT_Final.auto_nonstellar_psf = true;
BXT_Final.nonstellar_diameter = 0.0;
BXT_Final.sharpen_nonstellar = 0.90;
BXT_Final.correct_only = false;
BXT_Final.lunar_planetary = false;
BXT_Final.overlap = 0.20;

Console.writeln("Applying full BlurXTerminator to the processed starless image...");
report.check(BXT_Final.executeOn(masterLight));
report.ok();
Console.writeln("Final full BlurXTerminator run completed successfully.");

// ==========================================
// STEP 17: RECOMBINE STARS AND STARLESS IMAGE
// ==========================================

Console.writeln("");
Console.writeln("==========================================");
Console.writeln("          STAR RECOMBINATION");
Console.writeln("==========================================");

// masterLight is the processed starless image.
// starMaskWindow is the separately stretched star layer.

report.begin("combine", "Additive PixelMath; create separate output");
var PM = new PixelMath;

// Add the star layer to the processed starless image.
PM.expression = "$T + " + starMaskWindow.mainView.id;

PM.useSingleExpression = true;

// Create a separate final image.
PM.createNewImage = true;
PM.showNewImage = true;
PM.newImageId = baseName + "_RGB_Recombined";

Console.writeln("Starless image: " + masterLight.id);
Console.writeln("Star layer: " + starMaskWindow.mainView.id);
Console.writeln("Applying additive PixelMath recombination...");

report.note("Expression: " + PM.expression);
report.check(PM.executeOn(masterLight));

// Identify the newly created recombined image
var finalWindow = ImageWindow.activeWindow;

if (finalWindow.isNull)
{
    throw new Error("Star recombination failed.");
}

report.output = finalWindow.mainView.id;
report.note("Output: " + report.output);
report.ok();
Console.writeln("Recombined image: " + finalWindow.mainView.id);



// ==========================================
// STEP 18: FINAL NOISE REDUCTION
// ==========================================

Console.writeln("");
Console.writeln("==========================================");
Console.writeln("          FINAL NOISE REDUCTION");
Console.writeln("==========================================");

var finalWindow = ImageWindow.activeWindow;

report.begin("nxt2", "ML version = 0 (ML 3.1); denoise = 0.30; iterations = 2; colour separation = no; frequency separation = no");
var finalNXT = new NoiseXTerminator;

finalNXT.ml_version = 0;
finalNXT.enable_color_separation = false;
finalNXT.enable_frequency_separation = false;

// Gentle final noise reduction
finalNXT.denoise = 0.30;
finalNXT.iterations = 2;

Console.writeln("Target image: " + finalWindow.mainView.id);
Console.writeln("Denoise: 0.30");
Console.writeln("Iterations: 2");

Console.writeln("Applying final NoiseXTerminator...");

report.check(finalNXT.executeOn(finalWindow.mainView));
report.ok();

Console.writeln("Final NoiseXTerminator completed successfully.");



// ==========================================
// STEP 19: SCNR GREEN NOISE REDUCTION
// ==========================================

if (runSCNR)
{
    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("             SCNR GREEN REMOVAL");
    Console.writeln("==========================================");

    report.begin("scnr", "Green; amount = 1.00; preserve hue = yes; protection = Average Neutral");
    var SCNR_Process = new SCNR;

    SCNR_Process.amount = 1.00;
    SCNR_Process.preserveHue = true;
    SCNR_Process.colorToRemove = SCNR.Green;
    SCNR_Process.protectionMethod = SCNR.AverageNeutral;

    Console.writeln("Target colour: Green");
    Console.writeln("Protection method: Average Neutral");
    Console.writeln("Amount: 1.00");
    Console.writeln("Applying SCNR...");

    report.check(SCNR_Process.executeOn(finalWindow.mainView));
    report.ok();

    Console.writeln("SCNR completed successfully.");
}
else
{
    Console.writeln("");
    Console.writeln("==========================================");
    Console.writeln("             SCNR SKIPPED");
    Console.writeln("==========================================");

    Console.writeln("SCNR green noise reduction was disabled.");
}



// ==========================================
// STEP 20: OVERALL COLOUR SATURATION
// ==========================================

Console.writeln("");
Console.writeln("==========================================");
Console.writeln("       OVERALL COLOUR SATURATION");
Console.writeln("==========================================");

var saturationAmount = overallSaturation / 100;

// Increase the adjustment range for a more visible effect.
var saturationValue = 2.0 * saturationAmount;

Console.writeln("Slider position: " + overallSaturation);
Console.writeln("Saturation adjustment: " + saturationValue.toFixed(3));

report.begin("sat", "Slider = " + overallSaturation + "; uniform saturation adjustment = " + saturationValue.toFixed(3) + "; interpolation = Akima; hue shift = 0");
var SAT = new ColorSaturation;

SAT.HS = [
    [0.00000, saturationValue],
    [0.16667, saturationValue],
    [0.33333, saturationValue],
    [0.50000, saturationValue],
    [0.66667, saturationValue],
    [0.83333, saturationValue],
    [1.00000, saturationValue]
];

SAT.HSt = ColorSaturation.AkimaSubsplines;
SAT.hueShift = 0.000;

report.check(SAT.executeOn(finalWindow.mainView));
report.ok();

Console.writeln("Overall colour saturation applied.");

// Overall brightness on the final recombined image
if (overallBrightness != 1.0)
{
    Console.writeln("Applying overall brightness: " + overallBrightness.toFixed(2));
    report.begin("brightness", "Multiply by " + overallBrightness.toFixed(2) + "; rescale = no; truncate = yes");
    var brightnessPM = new PixelMath;
    brightnessPM.expression = "$T * " + overallBrightness.toFixed(2);
    brightnessPM.useSingleExpression = true;
    brightnessPM.createNewImage = false;
    brightnessPM.rescale = false;
    brightnessPM.truncate = true;
    report.check(brightnessPM.executeOn(finalWindow.mainView));
    report.ok();
}

// Close temporary starless and stars images

Console.writeln("");
Console.writeln("Cleaning up temporary images...");

// Close the processed starless image
if (!abeWindow.isNull)
{
    abeWindow.forceClose();
    Console.writeln("Closed processed starless image.");
}

// Close the separate stars image
if (!starMaskWindow.isNull)
{
    starMaskWindow.forceClose();
    Console.writeln("Closed separate stars image.");
}

// Keep the final combined image visible


for (var w = 0; w < ImageWindow.windows.length; ++w)
{
    if (ImageWindow.windows[w].mainView.id == baseName + "_RGB_Recombined")
    {
        finalWindow = ImageWindow.windows[w];
        break;
    }
}

if (finalWindow != null)
    finalWindow.show();

Console.writeln("Temporary image cleanup completed.");





Console.writeln("");
Console.writeln("Star recombination completed successfully.");
Console.writeln("Final image: " + baseName + "_RGB_Recombined");

Console.writeln("");
Console.writeln("==========================================");
report.outcome = "Full processing completed";
if (finalWindow != null) report.output = finalWindow.mainView.id;
Console.writeln("          PROCESSING COMPLETE");
Console.writeln("==========================================");






}

if (showMainDialog())
{
    var report = new ProcessingReport;
    try
    {
        main(report);
    }
    catch (processingError)
    {
        report.fail(processingError);
        report.error = String(processingError);
        report.outcome = "Stopped because of an error";
        Console.writeln("ERROR: " + processingError);
    }
    finally
    {
        showProcessingSummary(report);
    }
}