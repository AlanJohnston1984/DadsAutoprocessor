[README.md](https://github.com/user-attachments/files/36779458/README.md)
# Dad's Autoprocessor

**Version 1.0.0**

An automated RGB astrophotography processing script for PixInsight, designed to simplify the workflow from a linear RGB master image to a finished image while giving you control over the processing stages and final appearance.

## Features

- Optional RGB channel splitting, LinearFit and recombination
- Automatic Background Extraction and optional GradientCorrection
- BlurXTerminator correction and sharpening
- Automatic ImageSolver and optional SPCC using your own saved process settings
- StarNet2 star removal and adjustable stars-only stretching
- Multiscale Adaptive Stretch with adjustable target background and aggressiveness
- NoiseXTerminator noise reduction
- Star and starless image recombination
- Optional SCNR green noise reduction
- Adjustable overall colour saturation and brightness
- A live processing plan and a copyable completion report with selected settings, process results and errors

You can choose to run the entire workflow or stop at either of these intermediate stages:

- After RGB splitting, LinearFit and recombination
- After the stars-only stretch and AutoSTF reset, before Multiscale Adaptive Stretch

The original master image and other open images are intended to remain open. Save important work before running automated processing.

## Requirements

- PixInsight 1.9.6, build 1723 or later in the 1.9.6 series
- BlurXTerminator
- NoiseXTerminator
- StarNet2
- A linear, integrated RGB master image

The third-party processes must be installed separately. Dad's Autoprocessor uses PixInsight's built-in ImageSolver engine.

## Installation

1. Open PixInsight and navigate to **Resources > Updates > Manage Repositories**.
2. Click **Add** and enter the following repository address:

   `https://raw.githubusercontent.com/AlanJohnston1984/DadsAutoprocessor/main/updates/`

3. Confirm and go to **Resources > Updates > Check for Updates**.
4. Select the Dad's Autoprocessor package, install the update and restart PixInsight.
5. Open **Script > Utilities > Dads Autoprocessor**.

The repository is currently unsigned. PixInsight may display a security warning. Review the available source code before deciding whether to trust it.

## Using SPCC

To use automatic Spectrophotometric Color Calibration (SPCC):

1. Configure SPCC with the correct settings for your camera and filters.
2. Create a SPCC process icon in the PixInsight workspace and set its identifier to exactly `SPCC`.
3. Make sure the required Gaia catalogues and plate-solving configuration are available.
4. Enable **Run SPCC automatically after ImageSolver** in Dad's Autoprocessor.

SPCC is skipped if ImageSolver is unsuccessful or the saved SPCC icon is unavailable. No camera or filter settings are hard-coded.

## Using Dad's Autoprocessor

Open your linear RGB master, launch the script, choose your processing options and adjust the sliders to suit your image. The live processing plan shows the stages scheduled to run.

When processing finishes, the summary displays the selected settings, successful and failed processes, and skipped stages. You can copy the report to keep a record of the settings used for each image.

## Feedback

Suggestions, questions and bug reports are welcome through the [Issues](https://github.com/AlanJohnston1984/DadsAutoprocessor/issues) section of this repository.
