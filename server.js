const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

/* =============================
   TEMP DATABASE (IN MEMORY)
============================= */
let licenses = [];

/* =============================
   ACTIVATE ENDPOINT
============================= */
app.post('/activate', (req, res) => {
  const { license_key, device_id } = req.body;

  const license = licenses.find(l => l.key === license_key);

  if (!license) {
    return res.json({ status: "error", message: "Invalid key" });
  }

  // First activation
  if (!license.device_id) {
    license.device_id = device_id;
    return res.json({ status: "success" });
  }

  // Same device
  if (license.device_id === device_id) {
    return res.json({ status: "success" });
  }

  // Different device
  return res.json({ status: "error", message: "Key already used" });
});

/* =============================
   DODO WEBHOOK
============================= */
app.post('/webhook', (req, res) => {
  const data = req.body;

  try {
    console.log("Webhook:", data);

    if (data.event !== "payment.succeeded") {
      return res.sendStatus(200);
    }

    // Adjust based on actual Dodo payload
    const licenseKey =
      data.license_key ||
      data.data?.license_key ||
      data.data?.license?.key;

    if (!licenseKey) {
      console.log("No key in webhook");
      return res.sendStatus(400);
    }

    // Avoid duplicate
    if (!licenses.find(l => l.key === licenseKey)) {
      licenses.push({
        key: licenseKey,
        device_id: null
      });

      console.log("Saved key:", licenseKey);
    }

    res.sendStatus(200);

  } catch (err) {
    console.error(err);
    res.sendStatus(500);
  }
});

/* =============================
   HEALTH CHECK
============================= */
app.get('/', (req, res) => {
  res.send("ACX License Server Running");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});