document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function createTextElement(tagName, text) {
    const element = document.createElement(tagName);
    element.textContent = text;
    return element;
  }

  function renderActivities(activities) {
    activitiesList.replaceChildren();
    activitiesList.setAttribute("aria-busy", "false");

    Object.entries(activities).forEach(([name, details]) => {
      const activityCard = document.createElement("article");
      activityCard.className = "activity-card";

      const spotsLeft = details.max_participants - details.participants.length;
      activityCard.append(
        createTextElement("h4", name),
        createTextElement("p", details.description)
      );

      const schedule = document.createElement("p");
      schedule.append(createTextElement("strong", "Schedule: "), details.schedule);
      activityCard.append(schedule);

      const availability = document.createElement("p");
      availability.append(createTextElement("strong", "Availability: "), `${spotsLeft} spots left`);
      activityCard.append(availability);

      const participantsSection = document.createElement("div");
      participantsSection.className = "participants-section";
      participantsSection.append(
        createTextElement("h5", `Participants (${details.participants.length})`)
      );

      if (details.participants.length === 0) {
        const emptyMessage = createTextElement("p", "No students signed up yet.");
        emptyMessage.className = "no-participants";
        participantsSection.append(emptyMessage);
      } else {
        const participantsList = document.createElement("ul");
        participantsList.className = "participant-list";

        details.participants.forEach((email) => {
          const participant = document.createElement("li");
          participant.className = "participant";
          participant.append(createTextElement("span", email));

          const removeButton = document.createElement("button");
          removeButton.type = "button";
          removeButton.className = "remove-participant";
          removeButton.setAttribute("aria-label", `Unregister ${email} from ${name}`);
          removeButton.title = `Unregister ${email}`;
          removeButton.innerHTML = `
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
            </svg>
          `;
          removeButton.addEventListener("click", () => unregisterParticipant(name, email));
          participant.append(removeButton);
          participantsList.append(participant);
        });

        participantsSection.append(participantsList);
      }

      activityCard.append(participantsSection);
      activitiesList.append(activityCard);

      if (![...activitySelect.options].some((option) => option.value === name)) {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.append(option);
      }
    });
  }

  async function fetchActivities() {
    const response = await fetch("/activities");
    if (!response.ok) {
      throw new Error(`Failed to load activities: ${response.status}`);
    }

    renderActivities(await response.json());
  }

  async function unregisterParticipant(activity, email) {
    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/participants?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (!response.ok) {
        showMessage(result.detail || "Unable to unregister student.", "error");
        return;
      }

      showMessage(result.message, "success");
      try {
        await fetchActivities();
      } catch (error) {
        showMessage("Student was unregistered, but the activity cards could not be refreshed.", "error");
        console.error("Error refreshing activities:", error);
      }
    } catch (error) {
      showMessage("Failed to unregister student. Please try again.", "error");
      console.error("Error unregistering student:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        signupForm.reset();
        showMessage(result.message, "success");
        try {
          await fetchActivities();
        } catch (error) {
          showMessage("You signed up, but the activity cards could not be refreshed.", "error");
          console.error("Error refreshing activities:", error);
        }
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities().catch((error) => {
    activitiesList.textContent = "Failed to load activities. Please try again later.";
    activitiesList.setAttribute("aria-busy", "false");
    console.error("Error fetching activities:", error);
  });
});
