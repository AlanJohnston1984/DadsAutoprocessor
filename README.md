# Dad's Autoprocessor

Version 1.0.0 (release candidate)

An automated RGB astrophotography processing script for PixInsight. It provides optional RGB balancing, gradient correction, automated plate solving and optional SPCC, star removal, stretching, denoising, recombination, and finishing adjustments. Choose full processing or one of two intermediate stopping points. A copyable summary records settings, results and skipped steps.

## Requirements

- PixInsight 1.9.6, build 1723 or later in the 1.9.6 series. The update index currently targets this series. This release uses the official installed ImageSolver engine library; do not copy ImageSolver.js or ImageSolverDialog.js beside it.
- BlurXTerminator and NoiseXTerminator (installed and licensed separately, using versions compatible with the script's settings).
- StarNet2 installed.
- A linear, integrated RGB master image.
- For optional SPCC: configure the Gaia databases appropriate for your PixInsight setup, image metadata/plate solving, and save a SpectrophotometricColorCalibration process icon with the identifier `SPCC` in the workspace, using your own camera, filter and other settings.

The script does not bundle PixInsight or any third-party process, model, or licensed software.

## Installation using PixInsight updates

1. Open **Resources > Updates > Manage Repositories**.
2. Add the raw GitHub URL below, substituting the actual GitHub account name (and repository name if different). Keep the trailing slash:

   `https://raw.githubusercontent.com/YOUR-USERNAME/DadsAutoprocessor/main/updates/`

3. Confirm, then choose **Resources > Updates > Check for Updates**.
4. Select the Dad's Autoprocessor package, apply the update, and restart PixInsight.
5. Open **Script > Utilities > Dads Autoprocessor**. If necessary, regenerate feature scripts. Remove any obsolete manually registered duplicate of Dad's Autoprocessor.

This candidate is **unsigned**. PixInsight may warn or refuse installation/execution based on its security settings. Review the source and trust only repositories you recognise. The publisher has not yet obtained a PixInsight developer signing identity.

## Test before general release

The previous script's processing workflow was tested by the author. This candidate uses the installed ImageSolver library instead of local copies of the ImageSolver wrapper and dialog. That dependency change and installation through the updater need to be tested in PixInsight. Run it on a disposable copy of your master with a second unrelated image open, ensure both original images remain open, and verify ImageSolver, SPCC, the processing summary and both early stops.

The original master and other open images are intended to remain open. Save important images before running any automation. Intermediate images are cleaned up; an ABE background model may remain open.

## Publish to GitHub

Create a public repository named `DadsAutoprocessor` on GitHub, using the `main` branch. Extract the repository bundle and upload the **contents**, including the `src`, `tools`, and `updates` directories. Keep the directory structure; do not upload the outer repository bundle as the only file. After uploading, edit this README to substitute your actual account name in the URL.

Use only source files you own or have permission to distribute. The author should choose the project's distribution licence before publishing. No third-party PixInsight code is included in this repository.

## Future releases

Edit `src/scripts/DadsAutoprocessor/DadsAutoprocessor.js`, test it, update its version comment, then run the build helper with Python 3:

```sh
python tools/build_release.py 1.0.1 --date YYYY-MM-DD
```

Replace YYYY-MM-DD with the release date (or omit the date option). The helper generates the new installation ZIP and updates the XML index and ZIP checksum. Upload the changed source, new ZIP, and updated `updates.xri` together. The index references only the latest release so older versions are not offered again. Keep older ZIPs if you want a release archive. Do not edit a published package in place; increase the version number for each update. If a signing identity is obtained, sign the script and update index using PixInsight's official signing tools as part of the release procedure.
