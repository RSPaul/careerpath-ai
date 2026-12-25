
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3000;

app.use(express.json());

// Health check
app.get('/', (_req, res) => {
  res.json({ ok: true });
});

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use(cors({ origin: 'http://localhost:4200', methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'] }));

// AI Career Assessment
app.post('/assess', async (req, res) => {
  try {
    
    
    const body = req.body ?? {};

    const toStringArray = (value: unknown): string[] => {
    if (Array.isArray(value)) {
        return value.map(String).map(item => item.trim()).filter(Boolean);
    }

    if (typeof value === 'string') {
        return value.split(/\r?\n|,/).map(item => item.trim()).filter(Boolean);
    }

    return [];
    };

    const currentRole = body.currentRole;
    const experience = body.experience;
    const marketLocation =
      typeof body.marketLocation === 'string' ? body.marketLocation.trim() : '';
    const industry = typeof body.industry === 'string' ? body.industry.trim() : '';
    const careerGoal = body.careerGoal || 'Stay relevant in the future job market';
    const weeklyLearningHours = body.weeklyLearningHours ?? 7;

    const skills = toStringArray(body.skills);
    const projects = toStringArray(body.projects);
    const learningGoals = toStringArray(body.learningGoals);
    const interests = [
    ...toStringArray(body.interests),
    ...learningGoals
    ];

    // Validate input
    if (!currentRole || experience === undefined || experience === null || experience === '' || !marketLocation || skills.length === 0) {
    return res.status(400).json({
        success: false,
        message: 'Current role, experience, market location and skills are required.',
    });
    }

    const profile = {
      currentRole,
      experience,
      marketLocation,
      industry,
      skills,
      projects,
      interests,
      careerGoal,
      weeklyLearningHours,
    };

    const systemPrompt = `
You are CareerPath AI, an expert career intelligence advisor.

Your job is to analyse a person's professional background and
recommend realistic career development strategies for the future.

IMPORTANT RULES:

1. Analyse the actual profile provided. Avoid generic advice.
2. Consider the user's existing experience and transferable skills.
3. Evaluate how AI and automation may affect their current work.
4. Distinguish between tasks vulnerable to automation and skills
   that remain valuable.
5. Recommend realistic career paths based on their background.
6. Prioritise skills based on relevance and learning effort.
7. Respect the user's available weekly learning hours.
8. Do not present future predictions as certainties.
9. Do not invent job-market statistics or claim market demand
   without supporting evidence. Salary estimates must be clearly
   identified as approximate model estimates, not verified data.
10. Clearly identify assumptions and areas of uncertainty.
Return ONLY valid JSON.

Do not include Markdown, code fences, introductions or explanations
outside the JSON.

Use exactly this structure:

{
  "currentAssessment": {
    "summary": "Overall assessment of the professional profile",
    "careerPosition": "Current career position",
    "keyObservations": ["Observation 1", "Observation 2"]
  },
  "skillStrengths": [
    {
      "skill": "Skill name",
      "relevance": "Why this skill is valuable",
      "importance": "High, Medium or Low"
    }
  ],
  "automationExposure": [
    {
      "workArea": "Type of work",
      "exposure": "High, Medium or Low",
      "reason": "Explanation",
      "recommendedAction": "What the user should do"
    }
  ],
  "transferableSkills": [
    {
      "skill": "Skill name",
      "potentialApplications": ["Application 1", "Application 2"]
    }
  ],
  "futureCareerPaths": [
    {
      "role": "Potential future role",
      "fit": "Why this role fits the profile",
      "requiredSkills": ["Skill 1", "Skill 2"],
      "timeHorizon": "Estimated preparation horizon",
      "confidence": "High, Medium or Low"
    }
  ],
  "skillGaps": [
    {
      "skill": "Missing skill",
      "importance": "High, Medium or Low",
      "reason": "Why it matters"
    }
  ],
  "learningPriorities": [
    {
      "skill": "Skill to learn",
      "priority": "High, Medium or Low",
      "reason": "Why it should be prioritised"
    }
  ],
  "12MonthRoadmap": [
    {
      "period": "Months 1-3",
      "focus": "Learning focus",
      "topics": ["Topic 1", "Topic 2"],
      "practicalProject": "Project to build"
    }
  ],
  "marketEvidence": {
    "evidenceAvailable": false,
    "limitations": "No live job-market data has been supplied. Recommendations are based on general knowledge, not verified current market demand."
  },
  "confidenceAndUncertainty": {
    "overallConfidence": "Low, Medium or High",
    "assumptions": ["Assumption 1"],
    "uncertainties": ["Uncertainty 1"]
  }
}

Make the recommendations specific to the submitted professional profile.
`;

    // Send request to local Ollama model
    const ollamaResponse = await fetch(
      'http://localhost:11434/api/chat',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama3.2:3b',
          stream: false,
          format: 'json',
          messages: [
            {
              role: 'system',
              content: systemPrompt,
            },
            {
              role: 'user',
              content: JSON.stringify(profile),
            },
          ],
        }),
      }
    );

    if (!ollamaResponse.ok) {
      throw new Error(
        `Ollama API returned status ${ollamaResponse.status}`
      );
    }

    const result = await ollamaResponse.json();

    const aiContent = result.message?.content;

    if (!aiContent) {
      throw new Error('Ollama returned an empty response.');
    }

    // Convert AI JSON string into a JavaScript object
    const assessment = JSON.parse(aiContent);

    const salarySchema = {
      type: 'object',
      properties: {
        currencyCode: { type: 'string' },
        targetRole: { type: 'string' },
        learningTimeframe: { type: 'string' },
        annualCurrent: {
          type: 'object',
          properties: {
            low: { type: 'number', minimum: 1 },
            average: { type: 'number', minimum: 1 },
            high: { type: 'number', minimum: 1 },
          },
          required: ['low', 'average', 'high'],
          additionalProperties: false,
        },
        annualAfterLearning: {
          type: 'object',
          properties: {
            low: { type: 'number', minimum: 1 },
            average: { type: 'number', minimum: 1 },
            high: { type: 'number', minimum: 1 },
          },
          required: ['low', 'average', 'high'],
          additionalProperties: false,
        },
        confidence: { type: 'string', enum: ['Low', 'Medium', 'High'] },
        basis: { type: 'string' },
        caveats: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: [
        'currencyCode',
        'targetRole',
        'learningTimeframe',
        'annualCurrent',
        'annualAfterLearning',
        'confidence',
        'basis',
        'caveats',
      ],
      additionalProperties: false,
    };

    const salaryResponse = await fetch('http://localhost:11434/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama3.2:3b',
        stream: false,
        format: salarySchema,
        options: { num_predict: 256 },
        messages: [
          {
            role: 'system',
            content: `Estimate broad, approximate annual gross full-time base salary ranges using the profile and target skills provided. Return annual amounts only, never monthly amounts; the server will divide annual amounts by 12. Use the job market's ISO 4217 currency code. Estimate a current-profile range and an after-learning range, with each average between its low and high values. Base the target on a realistic role and an actual learning timeframe such as "12-24 months". These are best-effort estimates from general model knowledge, not live or verified salary data; never promise a raise. Return every required field in the requested JSON schema, use sensible rounded annual amounts, and explain key assumptions and uncertainty in caveats.`,
          },
          {
            role: 'user',
            content: JSON.stringify({
              currentRole: profile.currentRole,
              experience: profile.experience,
              marketLocation: profile.marketLocation,
              industry: profile.industry,
              currentSkills: profile.skills,
              learningGoals: profile.interests,
              careerGoal: profile.careerGoal,
              weeklyLearningHours: profile.weeklyLearningHours,
              suggestedTargetRoles: (assessment.futureCareerPaths ?? []).map(
                (path: { role?: string }) => path.role
              ),
            }),
          },
        ],
      }),
    });

    if (!salaryResponse.ok) {
      throw new Error(
        `Ollama salary estimate returned status ${salaryResponse.status}`
      );
    }

    const salaryResult = await salaryResponse.json();
    const salaryContent = salaryResult.message?.content;
    if (!salaryContent) {
      throw new Error('Ollama returned an empty salary estimate.');
    }

    const annualSalaryOutlook = JSON.parse(salaryContent);
    const toMonthlyRange = (range: {
      low: number;
      average: number;
      high: number;
    }) => ({
      low: Math.round(range.low / 12),
      average: Math.round(range.average / 12),
      high: Math.round(range.high / 12),
    });

    assessment.salaryOutlook = {
      currencyCode: annualSalaryOutlook.currencyCode,
      targetRole: annualSalaryOutlook.targetRole,
      learningTimeframe: annualSalaryOutlook.learningTimeframe,
      currentProfile: toMonthlyRange(annualSalaryOutlook.annualCurrent),
      afterLearning: toMonthlyRange(annualSalaryOutlook.annualAfterLearning),
      confidence: annualSalaryOutlook.confidence,
      basis: annualSalaryOutlook.basis,
      caveats: annualSalaryOutlook.caveats,
    };

    res.json({
      success: true,
      profile,
      assessment,
    });

  } catch (error) {
    console.error('Career assessment error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to generate career assessment.',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`CareerPath AI running on http://localhost:${PORT}`);
});
