import React, { useState, useRef } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [file, setFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('idle');
  const [financialData, setFinancialData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [excelUrl, setExcelUrl] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
    } else {
      alert('Please select a PDF file');
    }
  };

  const handleUpload = async () => {
    if (!file) {
      alert('Please select a PDF file first');
      return;
    }

    setUploadStatus('uploading');
    
    const formData = new FormData();
    formData.append('pdfFile', file);

    try {
      const response = await axios.post('/api/upload-pdf', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setFinancialData(response.data.data);
      setSummary(response.data.summary);
      
      // Create download link for Excel file
      const blob = new Blob([
        Uint8Array.from(atob(response.data.excelFile), c => c.charCodeAt(0))
      ], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      
      const url = URL.createObjectURL(blob);
      setExcelUrl(url);
      
      setUploadStatus('completed');
      
      // Add welcome message to chat
      setChatMessages([{
        type: 'bot',
        message: `Welcome! I've processed your financial report with ${response.data.data.length} days of data. You can ask me about specific dates, totals, or ranges. Try "Show me data for 01-Sep-2025" or "What's the total income?"`
      }]);

    } catch (error) {
      console.error('Upload failed:', error);
      alert('Failed to process PDF file');
      setUploadStatus('idle');
    }
  };

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !financialData) return;

    const userMessage = chatInput.trim();
    setChatMessages(prev => [...prev, { type: 'user', message: userMessage }]);
    setChatInput('');

    try {
      const response = await axios.post('/api/chat', {
        message: userMessage,
        financialData: financialData
      });

      setChatMessages(prev => [...prev, { type: 'bot', message: response.data.response }]);
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => [...prev, { 
        type: 'bot', 
        message: 'Sorry, I encountered an error processing your request.' 
      }]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === 'application/pdf') {
      setFile(droppedFile);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Financial Report Data Extractor</h1>
        <p>Upload your financial PDF and get structured Excel data instantly</p>
      </header>

      <div className="main-container">
        <div className="upload-section">
          <div className="upload-card">
            <h2>1. Upload Financial Report PDF</h2>
            <div 
              className="upload-area"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="upload-content">
                <p>Drag & drop your file here or click to browse</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </div>
            </div>
            
            {file && (
              <div className="file-info">
                <strong>Selected File:</strong> {file.name}
              </div>
            )}

            <button 
              className="upload-button"
              onClick={handleUpload}
              disabled={uploadStatus === 'uploading' || !file}
            >
              {uploadStatus === 'uploading' ? 'Processing...' : 'Extract Data & Generate Excel'}
            </button>

            {uploadStatus === 'completed' && (
              <div className="completion-section">
                <h3>Extraction Completed</h3>
                <p>Your Excel file is ready for download</p>
                
                <div className="summary-list">
                  <div className="summary-item">
                    <input type="checkbox" checked readOnly />
                    <label>Generated Excel File</label>
                    {excelUrl && (
                      <a 
                        href={excelUrl} 
                        download="financial-report.xlsx"
                        className="download-link"
                      >
                        Download
                      </a>
                    )}
                  </div>
                  
                  <div className="summary-item">
                    <input type="checkbox" checked readOnly />
                    <label>Extraction Summary</label>
                  </div>
                </div>

                {summary && (
                  <div className="summary-details">
                    <p><strong>Total Days Processed:</strong> {financialData?.length || 'N/A'}</p>
                    <p><strong>Total Income:</strong> {summary.totalIncome}</p>
                    <p><strong>Total Profit:</strong> {summary.totalProfit}</p>
                  </div>
                )}

                <div className="powered-by">
                  Powered by Air - Sound & Fast Processing
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="chat-section">
          <div className="chat-box">
            <h3>Financial Report Assistant</h3>
            <div className="chat-messages">
              {chatMessages.map((msg, index) => (
                <div key={index} className={`message ${msg.type}`}>
                  {msg.message.split('\n').map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              ))}
            </div>
            
            <form onSubmit={handleChatSubmit} className="chat-input-form">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about specific dates, totals, or ranges..."
                disabled={!financialData}
              />
              <button type="submit" disabled={!financialData || !chatInput.trim()}>
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;