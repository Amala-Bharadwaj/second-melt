# Second Melt

Second Melt is a furnace charge planner for aluminium recycling. You choose the alloy you want to make, list the scrap you have, and it works out the charge with the most scrap that still lands inside the alloy's registered composition limits. It then shows which element is stopping you from using more, and how much CO2 the scrap saves compared with making the same metal from primary aluminium.

Live tool: https://amala-bharadwaj.github.io/second-melt/

![Planning a 6061 charge from mixed scrap](gallery/01-plan-shop-scrap.png)

## Why this matters

Making a tonne of primary aluminium emitted 14.8 tonnes of CO2e on global average in 2023, according to the International Aluminium Institute, while recycling emits about 0.6 tonnes. Remelting is cheap in carbon, but once iron, copper or zinc are in a melt they cannot practically be taken out again. A plant can only dilute them with clean primary metal. That is why so much wrought scrap ends up downcycled, and why the chemistry of the scrap, not its quantity, decides how much of it can go back into a demanding alloy.

## What it does

The planner has four parts.

1. Plan a charge. Pick a target alloy (19 wrought and casting alloys), a batch size and a scrap pile. The crucible fills with the optimal charge, nine gauges show where the melt can land inside each element's window, and a note names the element at its limit and how many more kilograms a 10 percent looser limit would let in.
2. Worst case or assayed. In worst-case mode every element in every scrap sits at the edge of its alloy's specification, so the melt is in spec whatever the scrap really contains. In assayed mode each scrap sits at the middle of its range. The difference between the two is the value of measuring your scrap.
3. Compatibility map. A 19 by 19 grid gives, for every pair, the largest share of a melt that one scrap alloy can make up on its own, and the element that stops it.
4. Accuracy check. The same solver reruns the worked example in IBM's 1960s manual on aluminium alloy blending and compares its answer with the published one.

## How it works

Each charge is a linear program. The variables are the kilograms of each scrap, of primary ingot (LME grade P1020A) and of pure alloying additions. The batch must add up to the chosen size, no scrap can exceed what is on hand, and for each of nine elements (Si, Fe, Cu, Mn, Mg, Cr, Ni, Zn, Ti) the melt must sit between the alloy's minimum and maximum. In worst-case mode the maximum rows use every scrap's upper limit and the minimum rows use every scrap's lower limit, so both sides hold at once. The objective is scrap kilograms minus additions kilograms, which uses as much scrap as possible without padding the melt with alloying metal just to dilute it. An element that a target does not list is held to that alloy's "others, each" limit. The solver is javascript-lp-solver, and the whole thing runs in the browser with no server.

## Accuracy

Three checks run with `npm test` and `python test/crosscheck.py`.

1. Known answer. IBM's manual E20-0127-0, Linear Programming: Aluminum Alloy Blending, publishes a 20-material, 10,000 lb charge and the optimal answer from an IBM 1620. Second Melt reproduces every one of the nine published quantities to 0.001 lb and the cost of $2,149.248 exactly. The transcribed matrix is in `data/ibm_e20_0127.json`.
2. Hand calculation. Where one element blocks and primary metal carries none of it, the limit is the target maximum divided by the scrap maximum. For 2024 scrap into 6063 that is 0.10 / 4.9 = 2.041 percent, and the solver returns 2.041 percent.
3. Second solver. 200 random piles, targets and modes are solved again by an independent Python model with SciPy's HiGHS solver. The largest difference in the objective was 0.00000002 kg, every melt sat inside its window, and every alloy's own scrap fills 100 percent of it.

## Limitations

Scrap chemistry comes from the registered limits of each scrap's alloy, not from spectrometer readings of a real scrap yard. The "others, total" limit, tin, lead and other trace elements are not enforced. Melt loss, dross, coatings and magnesium burn-off are ignored, and pure alloying additions are counted at the primary aluminium carbon rate. Carbon factors are global averages, so a smelter running on hydropower would show smaller savings.

## Sources

1. The Aluminum Association, International Alloy Designations and Chemical Composition Limits for Wrought Aluminum and Wrought Aluminum Alloys (Teal Sheets), August 2018. https://www.aluminum.org/sites/default/files/2021-11/TealSheet.pdf
2. The Aluminum Association, Designations and Chemical Composition Limits for Aluminum Alloys in the Form of Castings and Ingot (Pink Sheets), 2025. https://www.aluminum.org/sites/default/files/2025-10/Pink%20Sheets%202025.pdf
3. International Aluminium Institute, Low carbon aluminium factsheet (14.8 t CO2e per tonne of primary aluminium, 2023). https://international-aluminium.org/landing/low-carbon-aluminium-factsheet/
4. International Aluminium Institute, 1.5 Degree Scenario, 2021 (0.6 t CO2e per tonne for recycling). https://international-aluminium.org/wp-content/uploads/2021/10/1.5-Degree-Scenario.pdf
5. London Metal Exchange, Chemical composition: Aluminium (P1020A). https://www.lme.com/-/media/Files/Physical-services/Brands/Chemical-composition/Chemical-composition-Aluminium.pdf
6. IBM, Linear Programming: Aluminum Alloy Blending, E20-0127-0. https://bitsavers.org/pdf/ibm/generalInfo/E20-0127-0_Linear_Programming_-_Aluminum_Alloy_Blending.pdf
7. Gaustad, Li and Kirchain, Modeling methods for managing raw material compositional uncertainty in alloy production, Resources, Conservation and Recycling 52 (2007) 180-207. https://doi.org/10.1016/j.resconrec.2007.03.005

The linear programming method for alloy blending is decades old and used throughout the industry. Second Melt does not claim the method; it makes it open, visual and checkable for anyone deciding what to do with scrap.

## Running it

    npm install
    npm run dev
    npm test
    python test/crosscheck.py

`npm run build` writes the static site to `docs/`, which GitHub Pages serves.
