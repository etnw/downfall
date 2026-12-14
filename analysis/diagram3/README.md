# Diagram 3: where the numbers of the preset `diagram_3` come from

The geometry preset `diagram_3` in `config/geometry.json` was measured on Diagram 3 of the official rule sheet (Golden 1994 instructions). The diagram shows one side of the frame in the start position, with the arrows lined up.

This folder holds the measured table (`measurements.json`) and the helper scripts that produced it. The scripts are developer helpers. They are not part of `npm test` and the game does not need them.

The scan, the crop and every other image of the rule sheet are copyrighted and are NOT in this repository. `.gitignore` keeps `*.png`, `*.npy` and `*.pdf` out of this folder.

## What is measured, estimated and unknown

| Value | Status |
|---|---|
| Wheel centres and rim radii | Measured (circle fit) |
| Slot count and slot centre angles at the start position | Measured |
| Start arrows on the wheels | Measured |
| Linear slot width (about 52 px, 15.5 units), slot depth, hub radius (about 35 px, 10.4 units) | Measured, the slot depth of wheels 2 and 4 only roughly |
| Rim gaps and centre line directions of the six links | Follow from the centres and radii |
| Chute entry angles on wheel 1 (about 300 and 65) and tray exit on wheel 5 (about 119) | Estimated by eye, not measured |
| Side offsets of player 2's side | Unknown. The rule sheet shows one side only. |

Precision: about plus or minus 1.5 percent on radii and plus or minus 2 degrees on angles. The source is a drawing, not a physical copy of the game.

## Method

1. Crop. Page 1 of the rule sheet PDF is rendered at 300 dpi and cropped to the diagram (see below). All pixel values refer to this crop of 1100 by 1330 pixels, x to the right, y downwards.
2. Hubs (`measure1.py`, `measure2.py`). A Hough transform finds the small hub circles. They give a first guess of the five wheel centres. A histogram of the dark pixels by distance from each hub shows the rim as a peak, which gives a first guess of each radius.
3. Rims (`measure3.py`). For each wheel the dark pixels within a few pixels of the guessed rim are fitted with a circle by least squares. The fit is repeated with the new centre and radius until it settles. The result is saved to `circles.npy` and is the source of the centres and rim radii.
4. Slots (`measure4.py`, `measure5.py`). `measure4.py` was a first look at the dark runs on rings inside each wheel. `measure5.py` is the one that counts: the white area of the picture is split into connected regions, the largest region on a ring at half the radius is taken as the wheel body, and on rings at 0.72, 0.80, 0.88 and 0.94 of the radius every run of white pixels that does not belong to the body is listed. The slots are open to the rim, so they are white but not part of the body. The middle of a run is the slot centre and its length is the angular width of the slot on that ring. The angular width shrinks towards the rim as it must for a slot of constant linear width. On wheel 3 the rings also cross white areas that are not slots, so only the two runs at 90 and 270 degrees count there.
5. Arrows (`measure6.py`). The arrows are solid dark triangles: dark connected regions of 250 to 1500 pixels, 15 to 60 pixels wide and high, that fill at least 85 percent of their convex hull. The angle of the centroid as seen from the centre of the nearest wheel is the arrow angle. Arrows inside the rim are the arrows on the wheels. The ones outside the rim belong to the frame.
6. Slot depth, links, scale (`measure7.py`). The slot depth is found by walking inwards from the rim along the centre line of each slot to the first dark pixel. For some slots the walk stops close to the rim (values near 0.96) and gives no depth. The other slots give 0.47 and 0.50 on wheel 2 and 0.54 to 0.56 on wheel 4, which is why those two depths are marked approximate. The script also prints the centre distances, rim gaps and directions of the six links, and the scale. With an image on disk it writes `overlay.png`, the crop with the fitted circles and angles drawn in, for a check by eye.

Angles are degrees clockwise from 12 o'clock as the player sees their own side, the convention of the engine.

## Scale and conversion to the preset

The scale factor is 0.2979 units per pixel, chosen so that wheel 5 has a diameter of 100 units (100 divided by twice its radius of 167.9 px). Centres are taken relative to the centre of wheel 1.

`config/geometry.json` has an arbitrary origin. Both presets put the centre of wheel 1 at x 100, y 30, so the preset values are x = 100 + unit x and y = 30 + unit y, with x to the right and y downwards. Diameters, slot width and hub radius are the unit values unchanged.

## How to run the scripts again

They need Python 3 with OpenCV (`cv2`) and NumPy, and read `diag3.png` and `circles.npy` from the current folder.

Make the crop from your own copy of the rule sheet PDF (called `rules.pdf` here), for example with pdftoppm from poppler:

```
cd analysis/diagram3
pdftoppm -r 300 -f 1 -l 1 -png -x 1340 -y 1680 -W 1100 -H 1330 rules.pdf diag3
mv diag3-1.png diag3.png
```

That is page 1 at 300 dpi, x 1340 to 2440 and y 1680 to 3010. The name of the file that pdftoppm writes can differ with the page count of the PDF. Rename it to `diag3.png`.

Then run the scripts in order. `measure3.py` writes `circles.npy`, which the later ones read:

```
python3 measure1.py
python3 measure2.py
python3 measure3.py
python3 measure4.py
python3 measure5.py
python3 measure6.py
python3 measure7.py
```

`measure2.py` and `measure3.py` start from hub positions that were typed in after looking at the output of the step before. `measure7.py` holds the slot and arrow angles read from `measure5.py` and `measure6.py`, and the slot width and hub radius in pixels, as typed-in values.

Do not commit `diag3.png`, `overlay.png`, `circles.npy` or the PDF.
