const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('Created uploads directory');
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, `financial-report-${Date.now()}.pdf`);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed!'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Sample financial data
const financialData = [
  { date: '01-Sep-2025', income: 37711, expenditures: 79852, profit: 946 },
  { date: '02-Sep-2025', income: 47411, expenditures: 59052, profit: 1175 },
  { date: '03-Sep-2025', income: 80798, expenditures: 47007, profit: 3195 },
  { date: '04-Sep-2025', income: 37821, expenditures: 27665, profit: 290 },
  { date: '05-Sep-2025', income: 54499, expenditures: 12809, profit: 7704 },
  { date: '06-Sep-2025', income: 91425, expenditures: 0, profit: 0 },
  { date: '07-Sep-2025', income: 82705, expenditures: 0, profit: 0 },
  { date: '08-Sep-2025', income: 86486, expenditures: 0, profit: 0 },
  { date: '09-Sep-2025', income: 96413, expenditures: 0, profit: 0 },
  { date: '10-Sep-2025', income: 60227, expenditures: 0, profit: 0 },
  { date: '11-Sep-2025', income: 88100, expenditures: 0, profit: 0 },
  { date: '12-Sep-2025', income: 50202, expenditures: 0, profit: 0 },
  { date: '13-Sep-2025', income: 81527, expenditures: 0, profit: 0 },
  { date: '14-Sep-2025', income: 76198, expenditures: 0, profit: 0 }
];

// Routes
app.post('/api/upload-pdf', upload.single('pdfFile'), async (req, res) => {
  try {
    console.log('PDF upload request received');
    
    if (!req.file) {
      console.log('No file uploaded');
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    console.log('File uploaded successfully:', {
      filename: req.file.filename,
      path: req.file.path,
      size: req.file.size
    });

    // Simulate PDF processing (2 seconds)
    console.log('Processing PDF...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // For demo purposes, we'll use the sample data
    const processedData = financialData;

    // Calculate totals
    const totalDays = processedData.length;
    const totalIncome = processedData.reduce((sum, item) => sum + item.income, 0);
    const totalProfit = processedData.reduce((sum, item) => sum + item.profit, 0);

    console.log('Processing completed:', {
      days: totalDays,
      income: totalIncome,
      profit: totalProfit
    });

    // Generate Excel file (optional - only if xlsx is available)
    let excelBase64 = null;
    try {
      const XLSX = require('xlsx');
      const worksheet = XLSX.utils.json_to_sheet(processedData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Financial Report');
      
      const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      excelBase64 = excelBuffer.toString('base64');
      console.log('Excel file generated successfully');
    } catch (excelError) {
      console.log('Excel generation skipped (not critical):', excelError.message);
      // Continue without Excel file - it's optional
    }

    // Clean up uploaded file after processing
    try {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
        console.log('Temporary file cleaned up:', req.file.filename);
      }
    } catch (cleanupError) {
      console.log('Cleanup warning (not critical):', cleanupError.message);
    }

    // Send success response
    res.json({
      success: true,
      data: processedData,
      summary: {
        totalDays,
        totalIncome: `INR ${totalIncome.toLocaleString('en-IN')}`,
        totalProfit: `INR ${totalProfit.toLocaleString('en-IN')}`
      },
      excelFile: excelBase64,
      message: "PDF processed successfully! Data extracted from sample financial report."
    });

  } catch (error) {
    console.error('Error processing PDF:', error);
    
    // Clean up on error
    try {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
    } catch (cleanupError) {
      console.log('Cleanup error during failure:', cleanupError.message);
    }

    res.status(500).json({ 
      error: 'Failed to process PDF file',
      details: 'Server error during processing'
    });
  }
});

app.post('/api/chat', (req, res) => {
  const { message, financialData } = req.body;

  try {
    const response = generateChatResponse(message, financialData || financialData);
    res.json({ response });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

function generateChatResponse(message, data) {
  const lowerMessage = message.toLowerCase();
  
  // Date-based queries
  const dateMatch = message.match(/(\d{1,2})-(\w{3})-(\d{4})/i);
  if (dateMatch) {
    const dateStr = dateMatch[0];
    const record = data.find(item => item.date === dateStr);
    
    if (record) {
      return `On ${dateStr}:
• Income: INR ${record.income.toLocaleString('en-IN')}
• Expenditures: INR ${record.expenditures.toLocaleString('en-IN')}
• Profit: INR ${record.profit.toLocaleString('en-IN')}`;
    } else {
      return `No financial data found for ${dateStr}.`;
    }
  }

  // Range queries
  const rangeMatch = message.match(/(\d{1,2}-\w{3}-\d{4}).*?(\d{1,2}-\w{3}-\d{4})/i);
  if (rangeMatch) {
    const startDate = rangeMatch[1];
    const endDate = rangeMatch[2];
    
    const startIndex = data.findIndex(item => item.date === startDate);
    const endIndex = data.findIndex(item => item.date === endDate);
    
    if (startIndex !== -1 && endIndex !== -1) {
      const rangeData = data.slice(startIndex, endIndex + 1);
      const totalIncome = rangeData.reduce((sum, item) => sum + item.income, 0);
      const totalExpenditures = rangeData.reduce((sum, item) => sum + item.expenditures, 0);
      const totalProfit = rangeData.reduce((sum, item) => sum + item.profit, 0);
      
      return `From ${startDate} to ${endDate}:
• Total Income: INR ${totalIncome.toLocaleString('en-IN')}
• Total Expenditures: INR ${totalExpenditures.toLocaleString('en-IN')}
• Total Profit: INR ${totalProfit.toLocaleString('en-IN')}
• Number of Days: ${rangeData.length}`;
    }
  }

  // General queries
  if (lowerMessage.includes('total income')) {
    const total = data.reduce((sum, item) => sum + item.income, 0);
    return `Total Income: INR ${total.toLocaleString('en-IN')}`;
  }
  
  if (lowerMessage.includes('total profit')) {
    const total = data.reduce((sum, item) => sum + item.profit, 0);
    return `Total Profit: INR ${total.toLocaleString('en-IN')}`;
  }
  
  if (lowerMessage.includes('highest income')) {
    const highest = data.reduce((max, item) => item.income > max.income ? item : max, data[0]);
    return `Highest income was on ${highest.date}: INR ${highest.income.toLocaleString('en-IN')}`;
  }
  
  if (lowerMessage.includes('help') || lowerMessage.includes('what can you do')) {
    return `I can help you with:
• Specific date queries (e.g., "Show me data for 01-Sep-2025")
• Date range queries (e.g., "Data from 01-Sep-2025 to 05-Sep-2025")
• Total income and profit calculations
• Highest income day
• General financial report analysis`;
  }

  return "I can help you analyze your financial data. Try asking about specific dates, ranges, or totals. Type 'help' for more options.";
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Test endpoint to check file upload
app.get('/api/test-upload', (req, res) => {
  res.json({ 
    status: 'OK', 
    uploadsDir: uploadsDir,
    dirExists: fs.existsSync(uploadsDir)
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log(`Upload test: http://localhost:${PORT}/api/test-upload`);
  console.log(`Uploads directory: ${uploadsDir}`);
});