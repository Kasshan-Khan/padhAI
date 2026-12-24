const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/AsyncHandler');
const { generateJson } = require('../utils/aiClient');
const { strList, int } = require('../utils/validate');

const generatePomodoroPlan = asyncHandler(async (req, res) => {
    // 1. Validation
    const available_hours = Number(req.body?.available_hours);
    if (!(available_hours > 0 && available_hours <= 16)) {
        throw new ApiError(400, "Available hours must be between 0 and 16");
    }
    const tasks = strList(req.body?.tasks, { name: "Tasks" });
    const pref = req.body?.preferences || {};
    const focusLength = int(pref.focus_length, { min: 15, max: 90, fallback: 25 });
    const breakLength = int(pref.break_length, { min: 3, max: 30, fallback: 5 });
    const focusLevel = ["low", "medium", "high"].includes(pref.focus_level) ? pref.focus_level : "medium";
    const timeOfDay = ["morning", "afternoon", "evening", "night"].includes(pref.time_of_day) ? pref.time_of_day : "anytime";
    const userDomain = req.user?.domain || "General Student";

    // 2. Build Prompt
    const prompt = `
You are an expert study planner using the Pomodoro Technique.
Create a study schedule for a student preparing for ${userDomain}.

**Inputs:**
- Available Time: ${available_hours} hours
- Tasks to Cover: ${tasks.join(', ')}
- Preferences: Break length ${breakLength} min, Focus Level ${focusLevel}, Time of Day ${timeOfDay}.

**Rules:**
- Each session is ${focusLength} min of focus followed by a ${breakLength} min break.
- Focus and breaks together must fit inside ${available_hours} hours.
- Every 4 sessions, schedule a longer break (15-30 min).
- Distribute tasks intelligently based on typical cognitive load for ${userDomain}.
- Return STRICT JSON only. No markdown.

**Output JSON Structure:**
{
  "pomodoro_length": ${focusLength},
  "break_length": ${breakLength},
  "total_sessions": 0,
  "schedule": [
    {
      "session": 1,
      "task": "Specific task name",
      "focus_minutes": ${focusLength},
      "break_minutes": ${breakLength},
      "note": "Brief tip"
    }
  ]
}
`;

    // 3. Ask the AI
    const plan = await generateJson(prompt);

    // 4. The timer trusts these numbers, so clamp them to sensible values
    const schedule = (Array.isArray(plan.schedule) ? plan.schedule : [])
        .filter((item) => item && item.task)
        .slice(0, 40)
        .map((item, index) => ({
            session: index + 1,
            task: String(item.task).slice(0, 200),
            focus_minutes: int(item.focus_minutes, { min: 1, max: 120, fallback: focusLength }),
            break_minutes: int(item.break_minutes, { min: 0, max: 60, fallback: breakLength }),
            note: String(item.note || "").slice(0, 300),
        }));
    if (!schedule.length) throw new ApiError(502, "The AI could not build a plan. Please try again.");

    // 5. Return Response
    return res.status(200).json(
        new ApiResponse(200, {
            pomodoro_length: focusLength,
            break_length: breakLength,
            total_sessions: schedule.length,
            schedule,
        }, "Pomodoro plan generated successfully")
    );
});

module.exports = {
    generatePomodoroPlan
};
