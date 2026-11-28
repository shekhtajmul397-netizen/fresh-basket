// FRESH BASKET AI CHAT

const aiHelpBtn = document.getElementById("aiHelpBtn");
const aiChatBox = document.getElementById("aiChatBox");
const aiCloseBtn = document.getElementById("aiCloseBtn");
const aiChatForm = document.getElementById("aiChatForm");
const aiMessageInput = document.getElementById("aiMessageInput");
const aiMessages = document.getElementById("aiMessages");

aiHelpBtn.addEventListener("click", () => {
  aiChatBox.style.display = "flex";
});

aiCloseBtn.addEventListener("click", () => {
  aiChatBox.style.display = "none";
});

function addMessage(message, type) {
  const div = document.createElement("div");
  div.className = type + "-message";
  div.textContent = message;
  aiMessages.appendChild(div);
  aiMessages.scrollTop = aiMessages.scrollHeight;
}

aiChatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const message = aiMessageInput.value.trim();
  if (!message) return;

  addMessage(message, "user");
  aiMessageInput.value = "";

  const loading = document.createElement("div");
  loading.className = "bot-message";
  loading.textContent = "Please wait...";
  aiMessages.appendChild(loading);

  try {
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message })
    });

    const data = await response.json();
    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong");
    }

    addMessage(data.answer || "Sorry, no answer received.", "bot");

  } catch (error) {
    loading.textContent = "Sorry! AI is not available right now.";
    console.error(error);
  }
});
