const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/AsyncHandler');
const { generateJson } = require('../utils/aiClient');
const { str, strList } = require('../utils/validate');

const generateEisenhowerMatrix = asyncHandler(async (req, res) => {
    // 1. Validation
    const tasks = strList(req.body?.tasks, { name: "Tasks" });
    const answers = {};
    for (const [key, value] of Object.entries(req.body?.answers || {}).slice(0, 10)) {
        answers[key] = str(value, { name: "Each reflection", max: 300 });
    }

    // 2. Build Prompt
    const prompt = `
You are an expert productivity assistant. Your task is to classify a list of tasks into the Eisenhower Matrix quadrants based on the user's reflective answers.

**Constraints:**
- You must return ONLY valid JSON.
- Do not include markdown formatting (like \`\`\`json).
- Do not include explanations.

**Input:**

User's Tasks:
${tasks.map((t, i) => `${i + 1}. ${t}`).join('\n')}

User's Reflections:
1. Deadlines: ${answers.q1_deadlines || "N/A"}
2. Goal Impact: ${answers.q2_goal_impact || "N/A"}
3. Can Postpone?: ${answers.q3_postpone || "N/A"}
4. Can Delegate?: ${answers.q4_delegate || "N/A"}
5. Mental Load: ${answers.q5_mental_load || "N/A"}
6. Consequences: ${answers.q6_consequences || "N/A"}
7. Priority Preference: ${answers.q7_priority_preference || "N/A"}

**Task:**
Analyze each task against the reflections.
- Urgent & Important: Tasks with immediate deadlines and high consequences/goal impact.
- Not Urgent but Important: Tasks with long-term goals, high impact, but no immediate deadline.
- Urgent but Not Important: Tasks that need immediate attention but have low long-term impact or can be delegated.
- Not Urgent and Not Important: Tasks with low impact, no deadline, high postpone capability.

**Output Format (STRICT JSON):**
{
  "urgent_important": ["Task Name 1", "Task Name 2"],
  "not_urgent_important": [],
  "urgent_not_important": [],
  "not_urgent_not_important": []
}
`;

    // 3. Ask the AI
    const raw = await generateJson(prompt);

    // 4. Every task must appear exactly once, whatever the AI returned
    const keys = ["urgent_important", "not_urgent_important", "urgent_not_important", "not_urgent_not_important"];
    if (!keys.some((key) => Array.isArray(raw[key]))) {
        throw new ApiError(502, "The AI answer could not be read. Please try again.");
    }
    const normalise = (text) => String(text).toLowerCase().replace(/^\d+\.\s*/, "").trim();
    const remaining = [...tasks];
    const matrix = {};
    for (const key of keys) {
        matrix[key] = [];
        for (const item of Array.isArray(raw[key]) ? raw[key] : []) {
            const index = remaining.findIndex((task) => normalise(task) === normalise(item));
            if (index !== -1) matrix[key].push(remaining.splice(index, 1)[0]);
        }
    }
    matrix.not_urgent_important.push(...remaining);

    // 5. Return Response
    return res.status(200).json(
        new ApiResponse(200, matrix, "Eisenhower Matrix generated successfully")
    );
});

module.exports = {
    generateEisenhowerMatrix
};
