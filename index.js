require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/auth',        require('./routes/auth'));
app.use('/api/users',       require('./routes/users'));
app.use('/api/criteria',    require('./routes/criteria'));
app.use('/api/evaluations', require('./routes/evaluations'));
app.use('/api/report',      require('./routes/report'));

app.get('*', (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`✅ ระบบประเมินผลการปฏิบัติงานเบื้องต้น → http://localhost:${PORT}`);
    console.log(`   admin / admin1234   (ฝ่ายบุคลากร)`);
    console.log(`   eval01 / eval1234   (กรรมการ)`);
    console.log(`   emp001 / emp1234    (ผู้รับการประเมิน)`);
  });
}

module.exports = app;
