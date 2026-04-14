export async function fetchCalcomEventTypes(apiKey) {
  if (!apiKey) {
    throw new Error("Clé API manquante.");
  }

  // Use a more widely compatible v2 version header or try without it if it fails
  const version = "2024-06-14"; 

  const response = await fetch("https://api.cal.com/v2/event-types", {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "cal-api-version": version
    },
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    if (response.status === 401) {
      throw new Error("Clé API Cal.com invalide ou expirée.");
    }
    const message = errorBody.message || response.statusText;
    throw new Error(`Erreur Cal.com (${response.status}): ${message}`);
  }

  const data = await response.json();
  
  // Cal.com v2 API typically returns { status: "success", data: [...] }
  const eventTypes = data.data || [];

  if (!Array.isArray(eventTypes)) {
    console.warn("Cal.com returned non-array data:", data);
    return [];
  }

  return eventTypes;
}
