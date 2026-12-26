import { NextRequest, NextResponse } from "next/server";
import { CircuitSchematicSchema } from "@/lib/schema/circuit";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const EXTRACTION_PROMPT = `You are a Hong Kong electrical engineering specialist (DSD Sewage Treatment Plant, EMSD CoP, BS 7671, IEC 60617).
Analyze the uploaded circuit diagram / schematic image or PDF and extract a complete structured JSON object matching this schema:

{
  "id": "string-kebab-case",
  "metadata": {
    "drawingNo": "string",
    "revision": "string",
    "title": "string",
    "plantName": "string (e.g. Sha Tin STW)",
    "substationName": "string",
    "utilityProvider": "CLP Power" | "HK Electric" | "On-Site Generation",
    "systemVoltageV": 380,
    "hvVoltageKv": 11,
    "frequencyHz": 50,
    "earthingSystem": "TN-S" | "TN-C-S" | "TT",
    "faultLevelKa": 50,
    "standard": "EMSD CoP / BS 7671 / IEC 60617",
    "designer": "AI Vision Extract",
    "checker": "Pending Engineer Review",
    "date": "2026-12-26"
  },
  "sources": [
    {
      "id": "src-1",
      "tag": "INC-1",
      "name": "string",
      "sourceType": "utility_hv_tx" | "utility_lv" | "standby_generator",
      "hvVoltageKv": 11,
      "lvVoltageV": 380,
      "ratingKva": 1000,
      "impedancePct": 6,
      "vectorGroup": "Dyn11",
      "incomerBreaker": {
        "tag": "Q01",
        "type": "ACB" | "MCCB",
        "ratingA": 1600,
        "poles": "4P" | "3P",
        "faultKa": 50,
        "relays": ["50/51", "50N/51N"]
      },
      "metering": ["CT 1600/5A", "A", "V", "kWh"],
      "cableSpec": "string",
      "busSection": "A" | "B" | "ESSENTIAL"
    }
  ],
  "bus": {
    "busbarRatingA": 1600,
    "busbarSpec": "1600A TPN Cu Busbar, 50kA 1s",
    "topology": "single_bus" | "split_bus_coupler" | "ats_dual_source",
    "couplerOrAts": {
      "tag": "BC-1",
      "type": "BUS_COUPLER_ACB" | "ATS_4P_MOTORIZED",
      "ratingA": 1600,
      "interlockNote": "string"
    }
  },
  "feeders": [
    {
      "id": "f-1",
      "tag": "P-101A",
      "name": "string",
      "processArea": "string",
      "busSection": "A" | "B" | "ESSENTIAL",
      "dutyRole": "Duty" | "Assist" | "Standby" | "Continuous" | "Intermittent" | "Essential" | "Spare",
      "loadType": "motor_pump" | "motor_blower" | "motor_screen" | "motor_mixer" | "motor_centrifuge" | "capacitor_bank" | "uv_disinfection" | "ups_scada" | "sub_db" | "chemical_dosing" | "spare",
      "ratedKw": 55,
      "phases": "3P" | "3P+N" | "1P+N",
      "voltageV": 380,
      "powerFactor": 0.86,
      "efficiency": 0.92,
      "diversityFactor": 1.0,
      "starterType": "VSD" | "SOFT_STARTER" | "STAR_DELTA" | "DOL" | "DIRECT_FEEDER" | "PFC_CONTROLLER" | "UPS_BYPASS" | "SPARE",
      "breaker": {
        "tag": "Q1",
        "type": "ACB" | "MCCB" | "MCB" | "FUSE_SWITCH",
        "ratingA": 160,
        "poles": "3P" | "4P" | "2P",
        "faultKa": 36
      },
      "protection": ["O/L", "E/F 50N"],
      "cable": { "spec": "3C x 50mm² Cu/XLPE/SWA/PVC", "lengthM": 30 },
      "control": {
        "controlVoltage": "24VDC" | "110VAC" | "220VAC",
        "modes": ["Local", "Remote", "SCADA"],
        "hasEmergencyStop": true,
        "hasThermalOverload": true,
        "plcSignals": ["DI: Run", "DI: Trip"]
      }
    }
  ]
}

Rules:
- Return ONLY valid JSON (no markdown fences, no commentary).
- Omit "couplerOrAts" if topology is "single_bus".
- Infer reasonable Hong Kong 380V 50Hz defaults if ratings are partially legible, keeping "sources" between 1 and 2 items and "feeders" at least 1 item.
- If a motor/pump starter is shown as an inverter/VFD, use "VSD". If thyristor soft-start, use "SOFT_STARTER".
`;

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function applySafeDefaults(candidate: unknown): Record<string, unknown> {
  const obj =
    candidate && typeof candidate === "object"
      ? { ...(candidate as Record<string, unknown>) }
      : {};
  const today = new Date().toISOString().slice(0, 10);

  if (!obj.id || typeof obj.id !== "string") {
    obj.id = `ai-extract-${Date.now()}`;
  }

  const meta =
    obj.metadata && typeof obj.metadata === "object"
      ? { ...(obj.metadata as Record<string, unknown>) }
      : {};
  obj.metadata = {
    drawingNo: "AI-EXTRACT-SLD-001",
    revision: "0",
    title: "AI Extracted HK STP Electrical Single Line Diagram",
    plantName: "HK Sewage Treatment Plant (Review Required)",
    substationName: "Extracted MCC / LV Board",
    utilityProvider: "CLP Power",
    systemVoltageV: 380,
    frequencyHz: 50,
    earthingSystem: "TN-S",
    faultLevelKa: 36,
    standard: "EMSD CoP / BS 7671 / IEC 60617",
    designer: "AI Vision Extract",
    checker: "Pending Engineer Review",
    date: today,
    ...meta,
  };

  if (obj.bus && typeof obj.bus === "object") {
    const bus = { ...(obj.bus as Record<string, unknown>) };
    if (bus.topology === "single_bus") {
      delete bus.couplerOrAts;
    }
    obj.bus = bus;
  }

  return obj;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const providerRaw = String(formData.get("provider") || "gemini").toLowerCase();
    const provider = providerRaw === "openai" ? "openai" : "gemini";
    const userApiKey = String(formData.get("apiKey") || "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No schematic file was uploaded." },
        { status: 400 },
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Uploaded file must be between 1 byte and 10 MB." },
        { status: 400 },
      );
    }

    const mimeType = file.type || "";
    const isPdf = mimeType === "application/pdf";
    if (!isPdf && !ALLOWED_IMAGE_TYPES.has(mimeType)) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Upload a PNG, JPEG, WebP image, or PDF schematic.",
        },
        { status: 400 },
      );
    }

    if (provider === "openai" && isPdf) {
      return NextResponse.json(
        {
          error:
            "OpenAI GPT-4o vision endpoint only supports images (PNG/JPEG/WebP). Switch provider to Gemini 2.5 Flash for PDF schematics, or convert the PDF page to PNG.",
        },
        { status: 400 },
      );
    }

    const apiKey =
      userApiKey ||
      (provider === "gemini"
        ? process.env.GEMINI_API_KEY?.trim() || ""
        : process.env.OPENAI_API_KEY?.trim() || "");

    if (!apiKey) {
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error:
            provider === "gemini"
              ? "No Gemini API key configured. Enter a key in the modal or set GEMINI_API_KEY on the server. You can also try the Offline Sample Scan Demo."
              : "No OpenAI API key configured. Enter a key in the modal or set OPENAI_API_KEY on the server. You can also try the Offline Sample Scan Demo.",
        },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const base64Data = buffer.toString("base64");

    let rawText = "";
    let model = "";

    if (provider === "gemini") {
      model = "gemini-2.5-flash";
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: EXTRACTION_PROMPT },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        }),
      });

      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        return NextResponse.json(
          {
            error: `Gemini API request failed (HTTP ${res.status}). Check your API key and quota.`,
            detail: detail.slice(0, 300),
          },
          { status: 502 },
        );
      }

      const payload = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else {
      model = "gpt-4o";
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          temperature: 0.1,
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: EXTRACTION_PROMPT },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType};base64,${base64Data}`,
                  },
                },
              ],
            },
          ],
        }),
      });

      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        return NextResponse.json(
          {
            error: `OpenAI API request failed (HTTP ${res.status}). Check your API key and quota.`,
            detail: detail.slice(0, 300),
          },
          { status: 502 },
        );
      }

      const payload = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = payload.choices?.[0]?.message?.content || "";
    }

    if (!rawText) {
      return NextResponse.json(
        { error: "AI model returned an empty response." },
        { status: 502 },
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripJsonFences(rawText));
    } catch {
      return NextResponse.json(
        {
          error:
            "AI model response could not be parsed as valid JSON. Try a clearer schematic image.",
        },
        { status: 422 },
      );
    }

    const withDefaults = applySafeDefaults(parsedJson);
    const validated = CircuitSchematicSchema.safeParse(withDefaults);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Extracted schematic failed HK STP schema validation.",
          issues: validated.error.issues.slice(0, 8),
        },
        { status: 422 },
      );
    }

    return NextResponse.json({
      schematic: validated.data,
      provider,
      model,
      warnings: [
        "AI-extracted ratings, breaker sizes, and cable specs must be verified by a Hong Kong Registered Electrical Worker / RPE before construction.",
      ],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
