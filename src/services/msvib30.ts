import { TestBattery } from "../types";

export const msvib30Battery: TestBattery = {
  id: "battery-msvib30",
  title: "Mind Sqore Visual-Spatial Intelligence Battery (MSVIB-30)",
  abbreviation: "MSVIB-30",
  version: 1,
  category: "Spatial & Perceptual Intelligence Batteries",
  description: "A 30-item performance battery measuring Visual-Spatial Intelligence (Gv), including 2D/3D Mental Rotation, Surface Development/Pattern Folding, and Spatial Perspective Projection. Standardized against general adult population norms (Spatial Index Mean = 100, SD = 15).",
  purpose: "A 30-item performance battery measuring Visual-Spatial Intelligence (Gv), including 2D/3D Mental Rotation, Surface Development/Pattern Folding, and Spatial Perspective Projection.",
  intendedPopulation: "General Adult, STEM, Aviation, & Architectural Populations (16+)",
  estTime: "10–12 minutes",
  instructions: "This battery measures spatial orientation, mental rotation, and 3D structural reasoning. For each item, mentally manipulate the shapes or coordinates described and select the single correct option.",
  disclaimer: "This test measures visual-spatial orientation and perceptual reasoning (Gv). It is intended for professional development and cognitive evaluation.",
  active: true,
  isArchived: false,
  normMean: 14.20,
  normSd: 4.80,
  iqMean: 100,
  iqSd: 15,
  visibilitySettings: {
    showComponentNames: true,
    showSectionBoundaries: true,
    showProgressByItem: true,
    showProgressBySection: true,
    showRemainingTime: true,
    showBreaks: false,
    showIntermediateResults: false
  },
  components: [
    {
      id: "comp-msvib-mcq",
      title: "Visual-Spatial Performance Subtest",
      type: "spatial_reasoning",
      description: "Read each spatial problem carefully and select the correct response.",
      randomizeItems: false,
      randomizeOptions: false,
      instructions: "Read each spatial problem carefully and select the correct response.",
      timeLimitSeconds: 720,
      questions: [
        // Subscale 1: Mental Rotation (1-10)
        {
          id: "q1",
          variableName: "msvib_mr_1",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "A 2D letter 'F' is rotated 90 degrees clockwise, then reflected horizontally. In which direction does the top horizontal bar point?",
          correctAnswerKey: "Left",
          options: [
            { label: "Up", value: "Up", score: 0 },
            { label: "Down", value: "Down", score: 0 },
            { label: "Left", value: "Left", score: 1 },
            { label: "Right", value: "Right", score: 0 }
          ],
          required: true
        },
        {
          id: "q2",
          variableName: "msvib_mr_2",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "Point P is located at coordinates (3, 4). If the coordinate grid is rotated 90 degrees counter-clockwise around (0,0), what are Point P's new coordinates?",
          correctAnswerKey: "(-4, 3)",
          options: [
            { label: "(-4, 3)", value: "(-4, 3)", score: 1 },
            { label: "(4, -3)", value: "(4, -3)", score: 0 },
            { label: "(-3, -4)", value: "(-3, -4)", score: 0 },
            { label: "(4, 3)", value: "(4, 3)", score: 0 }
          ],
          required: true
        },
        {
          id: "q3",
          variableName: "msvib_mr_3",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "An arrow points North-East (45°). If it is rotated 225 degrees clockwise, which direction is it pointing?",
          correctAnswerKey: "South-West",
          options: [
            { label: "South-West", value: "South-West", score: 1 },
            { label: "North-West", value: "North-West", score: 0 },
            { label: "South-East", value: "South-East", score: 0 },
            { label: "South", value: "South", score: 0 }
          ],
          required: true
        },
        {
          id: "q4",
          variableName: "msvib_mr_4",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "On a standard analog clock face, the hour hand points at 3. If it is rotated 150 degrees counter-clockwise, which number does it point to?",
          correctAnswerKey: "10",
          options: [
            { label: "10", value: "10", score: 1 },
            { label: "8", value: "8", score: 0 },
            { label: "9", value: "9", score: 0 },
            { label: "11", value: "11", score: 0 }
          ],
          required: true
        },
        {
          id: "q5",
          variableName: "msvib_mr_5",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "A letter 'L' is flipped vertically, then rotated 180 degrees. What is its final appearance equivalent to?",
          correctAnswerKey: "Horizontally flipped 'L'",
          options: [
            { label: "Standard 'L'", value: "Standard 'L'", score: 0 },
            { label: "Horizontally flipped 'L'", value: "Horizontally flipped 'L'", score: 1 },
            { label: "Upside-down 'L'", value: "Upside-down 'L'", score: 0 },
            { label: "90-degree rotated 'L'", value: "90-degree rotated 'L'", score: 0 }
          ],
          required: true
        },
        {
          id: "q6",
          variableName: "msvib_mr_6",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "Imagine a 3D cube. You look directly at the front face. If you rotate the cube 90 degrees UP, then 90 degrees RIGHT, which original face is now facing you?",
          correctAnswerKey: "Left Face",
          options: [
            { label: "Left Face", value: "Left Face", score: 1 },
            { label: "Bottom Face", value: "Bottom Face", score: 0 },
            { label: "Top Face", value: "Top Face", score: 0 },
            { label: "Back Face", value: "Back Face", score: 0 }
          ],
          required: true
        },
        {
          id: "q7",
          variableName: "msvib_mr_7",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "A triangle has vertices at (1,1), (1,4), and (3,1). If reflected across the Y-axis, what is the new position of the vertex originally at (3,1)?",
          correctAnswerKey: "(-3, 1)",
          options: [
            { label: "(-3, 1)", value: "(-3, 1)", score: 1 },
            { label: "(3, -1)", value: "(3, -1)", score: 0 },
            { label: "(-1, 3)", value: "(-1, 3)", score: 0 },
            { label: "(-3, -1)", value: "(-3, -1)", score: 0 }
          ],
          required: true
        },
        {
          id: "q8",
          variableName: "msvib_mr_8",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "If a right-pointing arrow is reflected vertically and then reflected horizontally, what is the net result?",
          correctAnswerKey: "Left-pointing arrow",
          options: [
            { label: "Left-pointing arrow", value: "Left-pointing arrow", score: 1 },
            { label: "Right-pointing arrow", value: "Right-pointing arrow", score: 0 },
            { label: "Up-pointing arrow", value: "Up-pointing arrow", score: 0 },
            { label: "Down-pointing arrow", value: "Down-pointing arrow", score: 0 }
          ],
          required: true
        },
        {
          id: "q9",
          variableName: "msvib_mr_9",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "An object is rotated 270 degrees counter-clockwise. This produces the exact same orientation as a single rotation of:",
          correctAnswerKey: "90 degrees clockwise",
          options: [
            { label: "90 degrees clockwise", value: "90 degrees clockwise", score: 1 },
            { label: "90 degrees counter-clockwise", value: "90 degrees counter-clockwise", score: 0 },
            { label: "180 degrees clockwise", value: "180 degrees clockwise", score: 0 },
            { label: "45 degrees counter-clockwise", value: "45 degrees counter-clockwise", score: 0 }
          ],
          required: true
        },
        {
          id: "q10",
          variableName: "msvib_mr_10",
          sphereTag: "Mental_Rotation",
          type: "multiple_choice",
          text: "Imagine a compass dial. If you face West and make a 135-degree turn to your left, which direction are you facing?",
          correctAnswerKey: "South-East",
          options: [
            { label: "South-East", value: "South-East", score: 1 },
            { label: "South-West", value: "South-West", score: 0 },
            { label: "North-East", value: "North-East", score: 0 },
            { label: "North-West", value: "North-West", score: 0 }
          ],
          required: true
        },

        // Subscale 2: Pattern Folding (11-20)
        {
          id: "q11",
          variableName: "msvib_pf_1",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "A square paper is folded in half from top to bottom, then folded left to right. A triangle hole is punched in the top-right corner. Unfolded, how many holes exist?",
          correctAnswerKey: "4",
          options: [
            { label: "1", value: "1", score: 0 },
            { label: "2", value: "2", score: 0 },
            { label: "4", value: "4", score: 1 },
            { label: "8", value: "8", score: 0 }
          ],
          required: true
        },
        {
          id: "q12",
          variableName: "msvib_pf_2",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "An unfolded cube net (cross shape): Center is Red, Top is Blue, Bottom is Green, Left is Yellow, Right is White, Far-Bottom is Black. Which face is OPPOSITE Red when folded?",
          correctAnswerKey: "Black",
          options: [
            { label: "Black", value: "Black", score: 1 },
            { label: "Green", value: "Green", score: 0 },
            { label: "Blue", value: "Blue", score: 0 },
            { label: "Yellow", value: "Yellow", score: 0 }
          ],
          required: true
        },
        {
          id: "q13",
          variableName: "msvib_pf_3",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "In the same cube net (Center Red, Top Blue, Bottom Green, Left Yellow, Right White, Far-Bottom Black), which face is OPPOSITE Yellow?",
          correctAnswerKey: "White",
          options: [
            { label: "White", value: "White", score: 1 },
            { label: "Black", value: "Black", score: 0 },
            { label: "Red", value: "Red", score: 0 },
            { label: "Green", value: "Green", score: 0 }
          ],
          required: true
        },
        {
          id: "q14",
          variableName: "msvib_pf_4",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "A circular filter paper is folded in quarters. Two small circular holes are punched through all layers near the center. How many holes appear when unfolded?",
          correctAnswerKey: "8",
          options: [
            { label: "4", value: "4", score: 0 },
            { label: "8", value: "8", score: 1 },
            { label: "2", value: "2", score: 0 },
            { label: "16", value: "16", score: 0 }
          ],
          required: true
        },
        {
          id: "q15",
          variableName: "msvib_pf_5",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "If a flat sheet with a diagonal crease is folded into a cone, what shape does the outer circular boundary form?",
          correctAnswerKey: "Circle",
          options: [
            { label: "Circle", value: "Circle", score: 1 },
            { label: "Ellipse", value: "Ellipse", score: 0 },
            { label: "Parabola", value: "Parabola", score: 0 },
            { label: "Triangle", value: "Triangle", score: 0 }
          ],
          required: true
        },
        {
          id: "q16",
          variableName: "msvib_pf_6",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "A rectangular strip of paper has its top-right corner folded down to the bottom edge. What shape is formed by the folded overlap?",
          correctAnswerKey: "Right-angled Triangle",
          options: [
            { label: "Right-angled Triangle", value: "Right-angled Triangle", score: 1 },
            { label: "Equilateral Triangle", value: "Equilateral Triangle", score: 0 },
            { label: "Rectangle", value: "Rectangle", score: 0 },
            { label: "Trapezoid", value: "Trapezoid", score: 0 }
          ],
          required: true
        },
        {
          id: "q17",
          variableName: "msvib_pf_7",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "An unfolded cylinder label is a flat rectangle measuring 10 cm wide by 4 cm high. When rolled into a cylinder without overlap, what is the cylinder height?",
          correctAnswerKey: "4 cm",
          options: [
            { label: "4 cm", value: "4 cm", score: 1 },
            { label: "10 cm", value: "10 cm", score: 0 },
            { label: "2.5 cm", value: "2.5 cm", score: 0 },
            { label: "14 cm", value: "14 cm", score: 0 }
          ],
          required: true
        },
        {
          id: "q18",
          variableName: "msvib_pf_8",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "A square sheet is folded along both diagonal lines. How many triangular segments/regions are delineated by the creases?",
          correctAnswerKey: "4",
          options: [
            { label: "4", value: "4", score: 1 },
            { label: "2", value: "2", score: 0 },
            { label: "8", value: "8", score: 0 },
            { label: "6", value: "6", score: 0 }
          ],
          required: true
        },
        {
          id: "q19",
          variableName: "msvib_pf_9",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "An unfolded cardboard box has 6 rectangular panels. Panels 1 & 3 are identical, Panels 2 & 4 are identical, and Panels 5 & 6 are identical. What 3D solid is formed?",
          correctAnswerKey: "Rectangular Prism (Cuboid)",
          options: [
            { label: "Rectangular Prism (Cuboid)", value: "Rectangular Prism (Cuboid)", score: 1 },
            { label: "Cube", value: "Cube", score: 0 },
            { label: "Triangular Prism", value: "Triangular Prism", score: 0 },
            { label: "Pyramid", value: "Pyramid", score: 0 }
          ],
          required: true
        },
        {
          id: "q20",
          variableName: "msvib_pf_10",
          sphereTag: "Pattern_Folding",
          type: "multiple_choice",
          text: "A paper square is folded diagonally in half to form a triangle, then folded in half again into a smaller triangle. A corner notch is cut off the folded tip. How many diamond shapes form in the center when fully opened?",
          correctAnswerKey: "1",
          options: [
            { label: "1", value: "1", score: 1 },
            { label: "2", value: "2", score: 0 },
            { label: "4", value: "4", score: 0 },
            { label: "0", value: "0", score: 0 }
          ],
          required: true
        },

        // Subscale 3: Spatial Visualization (21-30)
        {
          id: "q21",
          variableName: "msvib_sv_1",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "A 3x3x3 solid cube made of 27 smaller unit cubes is painted RED on all outer faces. How many small unit cubes have EXACTLY 3 red faces?",
          correctAnswerKey: "8",
          options: [
            { label: "4", value: "4", score: 0 },
            { label: "8", value: "8", score: 1 },
            { label: "12", value: "12", score: 0 },
            { label: "6", value: "6", score: 0 }
          ],
          required: true
        },
        {
          id: "q22",
          variableName: "msvib_sv_2",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "In the same 3x3x3 painted cube (27 unit cubes), how many small unit cubes have EXACTLY 2 red faces?",
          correctAnswerKey: "12",
          options: [
            { label: "8", value: "8", score: 0 },
            { label: "12", value: "12", score: 1 },
            { label: "6", value: "6", score: 0 },
            { label: "1", value: "1", score: 0 }
          ],
          required: true
        },
        {
          id: "q23",
          variableName: "msvib_sv_3",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "In the same 3x3x3 painted cube (27 unit cubes), how many small unit cubes have EXACTLY 1 red face?",
          correctAnswerKey: "6",
          options: [
            { label: "6", value: "6", score: 1 },
            { label: "12", value: "12", score: 0 },
            { label: "8", value: "8", score: 0 },
            { label: "1", value: "1", score: 0 }
          ],
          required: true
        },
        {
          id: "q24",
          variableName: "msvib_sv_4",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "In the same 3x3x3 painted cube (27 unit cubes), how many small unit cubes have NO red paint (0 painted faces)?",
          correctAnswerKey: "1",
          options: [
            { label: "0", value: "0", score: 0 },
            { label: "1", value: "1", score: 1 },
            { label: "2", value: "2", score: 0 },
            { label: "4", value: "4", score: 0 }
          ],
          required: true
        },
        {
          id: "q25",
          variableName: "msvib_sv_5",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "A cylinder stands upright on top of a larger square box. Looking directly from the TOP (plan view), what 2D shape do you see?",
          correctAnswerKey: "A circle inside a square",
          options: [
            { label: "A circle inside a square", value: "A circle inside a square", score: 1 },
            { label: "A rectangle inside a square", value: "A rectangle inside a square", score: 0 },
            { label: "A cylinder and a cube", value: "A cylinder and a cube", score: 0 },
            { label: "Two concentric circles", value: "Two concentric circles", score: 0 }
          ],
          required: true
        },
        {
          id: "q26",
          variableName: "msvib_sv_6",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "Looking at the same arrangement (cylinder on top of a box) directly from the FRONT (elevation view), what 2D shape do you see?",
          correctAnswerKey: "A rectangle on top of a rectangle",
          options: [
            { label: "A rectangle on top of a rectangle", value: "A rectangle on top of a rectangle", score: 1 },
            { label: "A circle on top of a square", value: "A circle on top of a square", score: 0 },
            { label: "A triangle on top of a rectangle", value: "A triangle on top of a rectangle", score: 0 },
            { label: "A circle inside a square", value: "A circle inside a square", score: 0 }
          ],
          required: true
        },
        {
          id: "q27",
          variableName: "msvib_sv_7",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "A block structure consists of a base row of 4 cubes, a second row of 3 cubes centered on top, and a third row of 2 cubes centered on top. How many total cubes are in the structure?",
          correctAnswerKey: "9",
          options: [
            { label: "9", value: "9", score: 1 },
            { label: "8", value: "8", score: 0 },
            { label: "10", value: "10", score: 0 },
            { label: "7", value: "7", score: 0 }
          ],
          required: true
        },
        {
          id: "q28",
          variableName: "msvib_sv_8",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "If you shine a flashlight directly above a cone pointing upward, what shape is the shadow cast on the floor directly beneath it?",
          correctAnswerKey: "Circle",
          options: [
            { label: "Circle", value: "Circle", score: 1 },
            { label: "Triangle", value: "Triangle", score: 0 },
            { label: "Point", value: "Point", score: 0 },
            { label: "Ellipse", value: "Ellipse", score: 0 }
          ],
          required: true
        },
        {
          id: "q29",
          variableName: "msvib_sv_9",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "If you shine the flashlight from the SIDE of the same cone, what shape is the shadow cast on a wall behind it?",
          correctAnswerKey: "Triangle",
          options: [
            { label: "Triangle", value: "Triangle", score: 1 },
            { label: "Circle", value: "Circle", score: 0 },
            { label: "Rectangle", value: "Rectangle", score: 0 },
            { label: "Parabola", value: "Parabola", score: 0 }
          ],
          required: true
        },
        {
          id: "q30",
          variableName: "msvib_sv_10",
          sphereTag: "Spatial_Visualization",
          type: "multiple_choice",
          text: "A sphere is sliced straight through by a flat plane. Regardless of the angle of the cut, what 2D shape is ALWAYS formed by the cross-section?",
          correctAnswerKey: "Circle",
          options: [
            { label: "Circle", value: "Circle", score: 1 },
            { label: "Ellipse", value: "Ellipse", score: 0 },
            { label: "Oval", value: "Oval", score: 0 },
            { label: "Parabola", value: "Parabola", score: 0 }
          ],
          required: true
        }
      ]
    }
  ],
  domains: [
    {
      id: "dom-msvib-mr",
      name: "Mental Rotation & Coordinate Manipulation",
      description: "Measures 2D/3D mental manipulation, coordinate grid rotations, and directional orientation.",
      minComponentsRequired: 1,
      componentWeights: { "comp-msvib-mcq": 1.0 },
      missingComponentPolicy: "exclude"
    },
    {
      id: "dom-msvib-pf",
      name: "Pattern Folding & Surface Development",
      description: "Measures unfolded sheet folding, 3D nets, paper creasing, and surface geometry.",
      minComponentsRequired: 1,
      componentWeights: { "comp-msvib-mcq": 1.0 },
      missingComponentPolicy: "exclude"
    },
    {
      id: "dom-msvib-sv",
      name: "Spatial Visualization & Perspective Projection",
      description: "Measures 3D spatial block counting, plan/elevation perspective projection, and cross-sections.",
      minComponentsRequired: 1,
      componentWeights: { "comp-msvib-mcq": 1.0 },
      missingComponentPolicy: "exclude"
    }
  ],
  compositeCalculations: [
    {
      id: "msvib_spatial_iq",
      name: "Visual-Spatial IQ Index",
      formula: "100 + 15 * ((mscib_cognitive_total_raw - 14.20) / 4.80)",
      domainWeights: { "dom-msvib-mr": 0.333, "dom-msvib-pf": 0.333, "dom-msvib-sv": 0.334 }
    }
  ],
  interpretationRules: [
    {
      id: "interp-msvib-superior",
      targetId: "msvib_spatial_iq",
      scoreType: "standard_score",
      minScore: 130,
      maxScore: 160,
      title: "Superior Spatial & Structural Reasoning Ability",
      summary: "Exceptional mastery of 3D visual mental manipulation, pattern folding, and structural visualization.",
      message: "Your Visual-Spatial IQ Index falls in the Superior range (>= 130). You demonstrate advanced capacity for spatial rotation, structural synthesis, and multi-perspective projections.",
      strengths: "Outstanding performance across Mental Rotation, Pattern Folding, and Spatial Perspective Projections.",
      limitations: "Standard automated evaluation.",
      nextSteps: "Ideal for advanced engineering, architecture, aviation, and complex spatial problem-solving roles.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    },
    {
      id: "interp-msvib-high",
      targetId: "msvib_spatial_iq",
      scoreType: "standard_score",
      minScore: 116,
      maxScore: 129,
      title: "High Visual-Spatial Ability",
      summary: "Above-average ability in mental rotation, surface development, and 3D visual analysis.",
      message: "Your Visual-Spatial IQ Index falls in the High range (116 – 129). You show strong proficiency in spatial orientation and 3D structural reasoning.",
      strengths: "Strong spatial visualization and 2D/3D coordinate transformations.",
      limitations: "Standard automated evaluation.",
      nextSteps: "Well-suited for STEM fields, CAD design, technical navigation, and architectural planning.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    },
    {
      id: "interp-msvib-average",
      targetId: "msvib_spatial_iq",
      scoreType: "standard_score",
      minScore: 85,
      maxScore: 115,
      title: "Average / Standard Spatial Ability",
      summary: "Normal adult proficiency in spatial orientation and 3D visual reasoning.",
      message: "Your Visual-Spatial IQ Index falls in the Average range (85 – 115), aligned with general population norms (Mean = 100, SD = 15).",
      strengths: "Reliable spatial orientation and everyday visual problem solving.",
      limitations: "May experience minor slowing on highly complex multi-step 3D rotations or overlapping pattern folds.",
      nextSteps: "Practice targeted 3D mental rotation exercises to build speed and accuracy.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    },
    {
      id: "interp-msvib-below",
      targetId: "msvib_spatial_iq",
      scoreType: "standard_score",
      minScore: 40,
      maxScore: 84,
      title: "Below Average Spatial Processing",
      summary: "Spatial processing performance below standardized population norms.",
      message: "Your Visual-Spatial IQ Index falls below the population average (< 85). Mental rotation and surface development tasks presented notable challenge.",
      strengths: "Engaged fully with performance items.",
      limitations: "Difficulty with mental coordinate transformations and 3D perspective projections.",
      nextSteps: "Engage in spatial visualization software or physical 3D modeling puzzles to strengthen perceptual orientation skills.",
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    }
  ]
};
