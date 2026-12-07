# Designer collaboration and local experiments

The shared Git branch is `feature/operator-console` in this repository. The update from the independent local lab was explicitly authorized by the user on 7 December 2026. Earlier local-only restrictions described the experiment before that authorization.

1. Fetch/pull designer changes before editing. Preserve uncommitted work and merge concurrent changes; do not overwrite a newer designer revision.
2. Keep the shared source positions/colors and review visual changes alongside behavior changes.
3. Run the build, appropriate tests and `npm run manual:export`. The legend imports the application's mappings.
4. Commit a concrete reviewed change. Push when requested, then verify that local HEAD matches the remote branch.

The separate `../switchboard-live-lab` folder remains an experimental copy with its own browser-storage namespace. It is not a second Git remote. Its current files were compared against designer baseline `a2f3ce2` before this integration. Future experiments should be deliberately reviewed and integrated rather than copied over a newer checkout wholesale.

The shared preview defaults to port 8810; the experiment uses 8814. Browser history/listeners belong to each origin. Shared code retains the existing `data-robots-console-v2` storage namespace to preserve earlier shared-project records. No browser logs, credentials or runtime caches are published with the code.
