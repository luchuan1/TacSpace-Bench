<div align="center">
  <img src="assets/mark.svg" width="50" alt="">
  <h1>TacSpace-Bench</h1>
  <p><strong>Tactile 3D mapping and spatial reasoning for dexterous manipulation</strong></p>
  <p>G1 EDU × RH56DFQ &nbsp; · &nbsp; MuJoCo simulation &nbsp; · &nbsp; 100 Hz control</p>
  <p><a href="https://luchuan1.github.io/TacSpace-Bench/"><b>Interactive project page ↗</b></a> &nbsp; · &nbsp; <a href="https://luchuan1.github.io/TacSpace-Bench/#reconstruction">3D reconstruction</a> &nbsp; · &nbsp; <a href="#development-results">Results</a> &nbsp; · &nbsp; <a href="https://luchuan1.github.io/TacSpace-Bench/credits.html">Sources</a></p>
  <a href="https://luchuan1.github.io/TacSpace-Bench/#explore"><img src="assets/tactile-map.gif" width="100%" alt="A simulated hand with its camera masked touches two objects and a dish. The corresponding 3D contact map updates in sync."></a>
  <p><em>Blind spatial task · archived v1.2 expert demonstration at 4× · observer camera and contact history</em></p>
</div>

**How does a hand discover where objects are when its camera is black?** A fingertip touches the first object at 10.17 s, the raised reference at 13.56 s and the dish rim at 19.95 s. In the robot frame, contact A lies **65.4 mm left** of B and **31.7 mm lower**. These distances describe the touched points.

[Scrub the replay](https://luchuan1.github.io/TacSpace-Bench/#explore) to inspect each contact, rotate the map and toggle the 6 × 6 × 6 contact grid. The expert uses simulator state for grasp planning after exploration. The task replay illustrates the sensing process.

## From contacts to shape

<a href="https://luchuan1.github.io/TacSpace-Bench/#reconstruction"><img src="assets/reconstruction.gif" width="100%" alt="Four successive tactile probes in a validation scene. Model-predicted occupancy is shown in blue and simulator reference geometry in gray."></a>

In a **separate V3 simulation study**, a frozen network estimated 3D occupancy and pairwise relations from touch, proprioception and language. The animation follows one selected validation sequence. [Choose two objects](https://luchuan1.github.io/TacSpace-Bench/#reconstruction) to check the estimated direction and distance after each probe.

| Offline study · 100 scenes | 1 probe | 3 probes | 6 probes | 10 probes |
| --- | ---: | ---: | ---: | ---: |
| Dominant direction accuracy | 70.67% | 80.67% | 85.58% | 85.75% |
| Mean absolute distance error | 3.35 cm | 3.00 cm | 2.82 cm | 2.89 cm |
| Occupancy IoU | 0.244 | 0.327 | 0.346 | 0.351 |

Scoring used 1,200 class-aligned ordered pairs per checkpoint. All reference directions were horizontal. Vertical generalization remains untested. A separate closed-loop study localized the target in 41 of 50 trials and completed placement in 15. [Spatial study data](spatial-study.json)

## Demonstrations

<div align="center"><a href="https://luchuan1.github.io/TacSpace-Bench/#explore"><img src="assets/overview.gif" width="804" alt="Four expert demonstrations covering recognition, physical properties, spatial reasoning and placement."></a></div>

| Task | Question | Camera input |
| --- | --- | --- |
| [01 · Object recognition](assets/object.mp4) | Can the hand reject a distractor and identify a sponge by touch? | All zeros |
| [02 · Hidden properties](assets/property.mp4) | Which of two visually identical bottles is heavier? | Head RGB |
| [03 · Spatial relations](assets/space.mp4) | Which object is immediately left of the elevated reference? | All zeros |
| [04 · Object placement](assets/sighted.mp4) | Can the hand find an empty bottle and place it in the right dish? | Sighted control |

The [interactive page](https://luchuan1.github.io/TacSpace-Bench/) synchronizes simulated motion with the peak normal force across five fingertips. The external replay camera reveals the scene to the viewer. The policy only receives its assigned inputs. The spatial example is an archived v1.2 training demonstration. The other three come from the v1.4 training selection of 600 episodes.

## Development results

[Explore all four milestones](https://luchuan1.github.io/TacSpace-Bench/#results) · [Download aggregate v1.4 results](results.json)

| Setting | Policy | Development | Training check |
| --- | --- | ---: | ---: |
| Blind recognition | 3D-Voxel-BC | 8/20 | 3/5 |
| Blind recognition | Matched BC without touch | 2/20 | 1/5 |
| Blind recognition | SmolVLA with tactile state | 1/20 | 2/5 |
| Hidden properties | 3D-Voxel-BC and Vision-Only BC | 0/10 each | 0/5 each |
| Sighted placement | Vision-Only BC and SmolVLA at K = 6 or 4 | 0/10 each | 0/5 each |

Five of eight tactile BC successes followed at least one rejected object. The matched no-touch comparison yielded six paired wins and zero losses (one-sided exact McNemar p = 0.015625). Eight successes in 20 trials do not establish an advantage over a theoretical one-in-three guess (one-sided p = 0.339). These are single-seed development runs. The 120 formal trials remain sealed and unevaluated.

## Scope and attribution

This repository hosts the interactive research page, simulation media, derived visualization data and aggregate results. It excludes model weights, evaluation seeds, training archives and robot description files. Open `index.html` in a browser to run the page locally. It uses relative paths and needs no build step.

- `maps.js` contains contact ticks, sensor indices, contact positions in tenths of a millimeter, normal forces in millinewtons, 10 Hz hand poses in millimeters and first-activation ticks for touched cells.
- `study.js` contains four validation snapshots, including predicted and reference occupancy, center positions, touch samples and pairwise estimates. Lengths are in millimeters.
- `spatial.js` handles the synchronized 3D views. `site.js` connects the videos, force traces, controls and score tables.

Objects include modified [Google Scanned Objects](https://research.google/blog/scanned-objects-by-google-research-a-dataset-of-3d-scanned-common-household-items/) © 2020 Google LLC and [YCB](https://ycb-benchmarks.s3.amazonaws.com/index.html) geometry under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Full object credits and rendering changes appear in the [replay notes](https://luchuan1.github.io/TacSpace-Bench/credits.html).
