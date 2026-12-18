# M2 · sensor-driven grip correction

This extends the [whole-body transfer](../transfer/README.md) with a simulated instrumented pickup station, wrist ranging and pad measurements. The controller sees an estimated mass and fore-aft offset, four noisy normal forces, two tray surface ranges and destination support. It never receives the friction coefficient. Joint and foot feedback remain idealized. This is a fixed-station experiment, without general vision or hardware control.

## Sourcing candidates

| Location | Candidate | Integration |
|---|---|---|
| Two wrists and one fixed pickup datum | [Panasonic HG-C1050](https://industry.panasonic.com/global/en/products/fasys/sensor/photoelectric/number/hg-c1050) | 50 ± 15 mm range, 30 µm specified repeatability, up to 40 mA per head at 24 V. Reserve 125 g per wrist including cable, force sensors and mounts. Observe Class 2 laser requirements in the manual. |
| Four jaws and two rails on each stand | [FUTEK LLB250 FSH03838](https://www.futek.com/store/oem-sensors-and-instruments/load-button/miniature-load-button-llb250/fsh03838) | 100 lbf bridge load button from the existing foot sensor family. Reserve a 12.7 mm diameter by 3.91 mm pocket behind each pad. Verify load path, zero drift, preload and rejection of shear. |
| Bridge acquisition | [TI ADS1220](https://www.ti.com/lit/ds/symlink/ads1220.pdf) | Candidate dedicated converter per bridge with programmable gain. Verify excitation, filtering, timing, calibration and optical analog input conditioning. |

The shapes are illustrative. No mounting drawings, optics, electrical interfaces or prototype have been validated. The optical model intersects a ray with the moving tray top plane. Its origin is 58 mm forward and 215 mm below each wrist pitch centre. It checks tray bounds and range. Occlusion, reflection, wiring and cable motion need separate validation.

## Decision boundary

The sensor adapter simulates 25 static fixture samples using tared weight and known tray geometry. Median estimates drive a separate planning model. The physical simulation retains actual mass and offset. The fore-aft stance reference and ankle moment calculation both shift forward 7 mm to keep the wrist path reachable. A placement check uses distance to station B, separately from actual distance travelled from the shifted start.

After capture, sample every 5 ms with a two-sample delay. Gaussian standard deviations are assumptions of 0.35 N for static weight, 0.18 mm for the edge scan, 0.14 N per button and 0.07 mm per wrist. Only pad-to-tab contact counts. The policy compares the larger of the two increases in wrist range to a pre-lift baseline. Two consecutive readings above 0.55 mm with over 0.26 mm growth in 30 ms trigger a single escalation from 45 to 135 N per jaw. Effort changes by at most 14 N per sample. The controller does not estimate friction or choose the minimum sufficient force.

Loss of range, low pad force or over 6 mm relative drop during monitoring terminates the simulation. This does not model a safe stop or recovery. The load cells at station B trigger release. True tray pose is retained for evaluation and catastrophic fall detection. The graph shows the grip setpoint and weakest pad force, including opening after release. The decision replay reconstructs the policy from sensor logs only.

## Evidence and limits

With identical 6 kg, −6 mm start offset and μ = 0.18, fixed grip loses the tray before walking. Feedback triggers at 1.675 s and reaches the second stand in six steps. The 3 kg case retains 45 N. The μ = 0.12 case transfers at the higher command. The μ = 0.05 case still fails. A missing left range channel prevents lift. Two integration steps and three noise seeds exercise these outcomes. No general reliability claim follows from this small set.

The D4 replay adds 1.92 W for the wrist heads and a 2 W allowance for electronics. Station instrumentation is externally powered. Simultaneous peak demand reserves about 3.95 A of 4.2 A. A 36 V start still fails the modeled pack floor. The jaw power budget does not resolve actual current by force. The 6 kg tests assume even sharing with no reserve. Measure force slew and available grip control on the PGC-140-50, ADC delay, optical dropout, contact compliance and clamping damage before considering a physical trial.

## Reproduce

From m2 with the previous study CAD outputs and environments.

```sh
OPENBLAS_NUM_THREADS=1 /tmp/k1-sim/bin/python perception/testbed.py
node transfer/power.mjs --sensors
python perception/check.py
OPENBLAS_NUM_THREADS=1 /tmp/k1-sim/bin/python perception/repeat.py
cd torso/view
npm install
node build-perception.mjs
```

Open out/perception/M2-Perception.html. Use Lift ×0.1 to inspect the first correction. The primary CSV includes 1 ms and 0.5 ms runs at seed 42. The repeat CSV uses seeds 7 and 93 at 1 ms. Observation columns in results.json are seconds, target N, relative drop mm, four pad readings N, two ranges mm and destination support N. Missing ranges are null.
