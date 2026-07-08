const express = require('express');
const app = express();
const PORT = 3000;

app.get('/', (req, res) => {
    res.send('Agri-Waste Platform is working! ✅');
});

app.listen(PORT, () => {
    console.log('========================================');
    console.log('✅ Server is running!');
    console.log(`🌐 Open your browser and go to: http://localhost:${PORT}`);
    console.log('========================================');
});
