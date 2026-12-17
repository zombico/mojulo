### Furnished WebGPU interiors

The standalone WebGPU exporter fits upholstery to supported sofa and chair frames. It derives lights from floor lamps and daylight openings, bakes room lighting, and keeps the plan cameras alongside sofa views. A fitted throw and pillows are available for the matching bench sofa. Other engine exports keep their original geometry.

Run `node scripts/webgpu-geocube/visual-check.mjs OUT` from control with MOJULO_CHROMIUM set. Supply case names after OUT to narrow the run to lounge, crypt, city, grove, trail, fire or field. To compare against reviewed PNGs, point WEBGPU_BASELINE to a previous output directory. Use a different OUT for every comparison. The check flags blank frames, dimension changes, SSIM below 0.96 or mean CIEDE2000 above 4. Compare on the same GPU and browser. Software WebGPU can be selected with WEBGPU_SOFTWARE=1.
