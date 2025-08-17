import { useState } from 'react';
import Head from 'next/head';

export default function Home() {
  const [transcript, setTranscript] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [summary, setSummary] = useState('');
  const [editableSummary, setEditableSummary] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [emailRecipients, setEmailRecipients] = useState('');
  const [message, setMessage] = useState('');
  const [currentStep, setCurrentStep] = useState(1);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailModalContent, setEmailModalContent] = useState({ type: '', title: '', message: '', details: '' });
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [estimatedReadTime, setEstimatedReadTime] = useState(0);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setTranscript(content);
        setCurrentStep(2);
        updateWordCount(content);
        showToastMessage('📄 File uploaded successfully!');
      };
      reader.readAsText(file);
    } else {
      setMessage('Please upload a valid text file (.txt)');
      showToastMessage('❌ Invalid file type. Please upload a .txt file.');
    }
  };

  const updateWordCount = (text: string) => {
    const words = text.trim().split(/\s+/).filter(word => word.length > 0);
    const count = words.length;
    setWordCount(count);
    setEstimatedReadTime(Math.ceil(count / 200)); // Average reading speed: 200 words/minute
  };

  const showToastMessage = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const generateSummary = async () => {
    if (!transcript.trim()) {
      setMessage('Please provide a transcript first');
      return;
    }

    setIsGenerating(true);
    setMessage('');
    setCurrentStep(3);

    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transcript,
          customPrompt: customPrompt || 'Create a comprehensive summary of the meeting notes with key points and action items',
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSummary(data.summary);
        setEditableSummary(data.summary);
        setMessage('Summary generated successfully! ✨');
        setCurrentStep(4);
        showToastMessage('✨ AI summary generated successfully!');
        updateWordCount(data.summary);
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error) {
      setMessage('❌ Failed to generate summary. Please try again.');
    }

    setIsGenerating(false);
  };

  const sendEmail = async () => {
    if (!editableSummary.trim()) {
      setEmailModalContent({
        type: 'error',
        title: '❌ No Summary Available',
        message: 'Please generate a summary first before sending an email.',
        details: 'You need to have a meeting summary ready to share via email.'
      });
      setShowEmailModal(true);
      return;
    }

    if (!emailRecipients.trim()) {
      setEmailModalContent({
        type: 'error',
        title: '📧 Missing Recipients',
        message: 'Please enter at least one recipient email address.',
        details: 'You can add multiple emails separated by commas (e.g., john@example.com, jane@example.com)'
      });
      setShowEmailModal(true);
      return;
    }

    setIsSending(true);
    setEmailModalContent({
      type: 'loading',
      title: '📤 Sending Email',
      message: 'Your meeting summary is being sent...',
      details: `Sending to: ${emailRecipients}`
    });
    setShowEmailModal(true);

    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipients: emailRecipients,
          summary: editableSummary,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setEmailModalContent({
          type: 'success',
          title: '✅ Email Sent Successfully!',
          message: 'Your meeting summary has been delivered.',
          details: `Sent to ${data.recipients?.length || 1} recipient(s): ${data.recipients?.join(', ') || emailRecipients}`
        });
        setEmailRecipients('');
        setMessage('📧 Email sent successfully!');
        showToastMessage('📧 Email delivered successfully!');
      } else {
        setEmailModalContent({
          type: 'error',
          title: '❌ Email Delivery Failed',
          message: 'There was an error sending your email.',
          details: data.error || 'Please check your email configuration and try again.'
        });
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error) {
      setEmailModalContent({
        type: 'error',
        title: '❌ Connection Error',
        message: 'Failed to send email due to network issues.',
        details: 'Please check your internet connection and try again.'
      });
      setMessage('❌ Failed to send email. Please try again.');
    }

    setIsSending(false);
  };

  const closeEmailModal = () => {
    setShowEmailModal(false);
    setEmailModalContent({ type: '', title: '', message: '', details: '' });
  };

  const resetApp = () => {
    setTranscript('');
    setCustomPrompt('');
    setSummary('');
    setEditableSummary('');
    setEmailRecipients('');
    setMessage('');
    setCurrentStep(1);
    setWordCount(0);
    setEstimatedReadTime(0);
  };

  return (
    <>
      <Head>
        <title>AI Meeting Notes Summarizer</title>
        <meta name="description" content="AI-powered meeting notes summarizer and sharer" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      </Head>

      <style jsx global>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          background: ${isDarkMode ? 
            'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e293b 100%)' : 
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
          };
          min-height: 100vh;
          color: ${isDarkMode ? '#f8fafc' : '#333'};
          transition: all 0.3s ease;
        }
        
        .container {
          max-width: 900px;
          margin: 0 auto;
          padding: 20px;
          min-height: 100vh;
        }
        
        .card {
          background: ${isDarkMode ? 
            'rgba(30, 41, 59, 0.95)' : 
            'rgba(255, 255, 255, 0.95)'
          };
          backdrop-filter: blur(20px);
          border-radius: 24px;
          box-shadow: ${isDarkMode ? 
            '0 25px 50px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.1)' : 
            '0 25px 50px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(255, 255, 255, 0.2)'
          };
          overflow: hidden;
          transition: all 0.4s ease;
          border: 1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.2)'};
        }
        
        .header {
          background: ${isDarkMode ? 
            'linear-gradient(135deg, #6366f1, #8b5cf6, #a855f7)' : 
            'linear-gradient(135deg, #4f46e5, #7c3aed)'
          };
          color: white;
          padding: 40px 30px;
          text-align: center;
          position: relative;
          overflow: hidden;
        }
        
        .header::before {
          content: '';
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
          animation: float 6s ease-in-out infinite;
        }
        
        .header-content {
          position: relative;
          z-index: 2;
        }
        
        .header h1 {
          font-size: 2.8rem;
          font-weight: 800;
          margin-bottom: 12px;
          background: linear-gradient(45deg, #ffffff, #e0e7ff);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .header p {
          font-size: 1.1rem;
          opacity: 0.9;
        }
        
        .content {
          padding: 30px;
        }
        
        .progress-bar {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
          position: relative;
        }
        
        .progress-step {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          font-weight: 600;
          font-size: 14px;
          transition: all 0.3s ease;
          z-index: 2;
        }
        
        .progress-step.active {
          background: #4f46e5;
          color: white;
          transform: scale(1.1);
        }
        
        .progress-step.completed {
          background: #10b981;
          color: white;
        }
        
        .progress-step.inactive {
          background: #e5e7eb;
          color: #9ca3af;
        }
        
        .progress-line {
          position: absolute;
          top: 50%;
          left: 0;
          right: 0;
          height: 2px;
          background: #e5e7eb;
          z-index: 1;
        }
        
        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #4f46e5, #10b981);
          transition: width 0.5s ease;
        }
        
        .section {
          margin-bottom: 30px;
          padding: 30px;
          border-radius: 20px;
          border: 2px solid transparent;
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          background: ${isDarkMode ? 'rgba(51, 65, 85, 0.3)' : 'rgba(248, 250, 252, 0.3)'};
          backdrop-filter: blur(10px);
        }
        
        .section.active {
          background: ${isDarkMode ? 
            'linear-gradient(135deg, rgba(79, 70, 229, 0.1), rgba(124, 58, 237, 0.1))' : 
            'linear-gradient(135deg, rgba(248, 250, 252, 0.8), rgba(241, 245, 249, 0.9))'
          };
          border-color: ${isDarkMode ? '#8b5cf6' : '#4f46e5'};
          box-shadow: ${isDarkMode ? 
            '0 8px 32px rgba(139, 92, 246, 0.15)' : 
            '0 8px 32px rgba(79, 70, 229, 0.15)'
          };
          transform: translateY(-2px);
        }
        
        .section h3 {
          font-size: 1.4rem;
          font-weight: 700;
          margin-bottom: 20px;
          color: ${isDarkMode ? '#e2e8f0' : '#1f2937'};
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .step-number {
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          color: white;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          font-weight: 700;
          box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3);
        }
        
        .file-upload {
          position: relative;
          display: inline-block;
          margin-bottom: 15px;
        }
        
        .file-upload input[type="file"] {
          position: absolute;
          left: -9999px;
        }
        
        .file-upload-label {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          padding: 16px 28px;
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          color: white;
          border-radius: 16px;
          cursor: pointer;
          font-weight: 600;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 4px 20px rgba(79, 70, 229, 0.25);
        }
        
        .file-upload-label:hover {
          background: linear-gradient(135deg, #4338ca, #6d28d9);
          transform: translateY(-3px);
          box-shadow: 0 8px 30px rgba(79, 70, 229, 0.4);
        }
        
        .textarea {
          width: 100%;
          padding: 18px;
          border: 2px solid ${isDarkMode ? 'rgba(71, 85, 105, 0.5)' : '#e5e7eb'};
          border-radius: 16px;
          font-size: 15px;
          font-family: inherit;
          resize: vertical;
          transition: all 0.3s ease;
          background: ${isDarkMode ? 'rgba(30, 41, 59, 0.5)' : 'rgba(255, 255, 255, 0.9)'};
          color: ${isDarkMode ? '#f1f5f9' : '#1f2937'};
        }
        
        .textarea:focus {
          outline: none;
          border-color: ${isDarkMode ? '#8b5cf6' : '#4f46e5'};
          box-shadow: 0 0 0 4px ${isDarkMode ? 'rgba(139, 92, 246, 0.15)' : 'rgba(79, 70, 229, 0.15)'};
          transform: translateY(-1px);
        }
        
        .input {
          width: 100%;
          padding: 18px;
          border: 2px solid ${isDarkMode ? 'rgba(71, 85, 105, 0.5)' : '#e5e7eb'};
          border-radius: 16px;
          font-size: 15px;
          font-family: inherit;
          transition: all 0.3s ease;
          background: ${isDarkMode ? 'rgba(30, 41, 59, 0.5)' : 'rgba(255, 255, 255, 0.9)'};
          color: ${isDarkMode ? '#f1f5f9' : '#1f2937'};
        }
        
        .input:focus {
          outline: none;
          border-color: ${isDarkMode ? '#8b5cf6' : '#4f46e5'};
          box-shadow: 0 0 0 4px ${isDarkMode ? 'rgba(139, 92, 246, 0.15)' : 'rgba(79, 70, 229, 0.15)'};
          transform: translateY(-1px);
        }
        
        .button {
          padding: 16px 32px;
          border: none;
          border-radius: 16px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          display: inline-flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          position: relative;
          overflow: hidden;
        }
        
        .button::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
          transition: left 0.5s ease;
        }
        
        .button:hover::before {
          left: 100%;
        }
        
        .button-primary {
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          color: white;
        }
        
        .button-primary:hover:not(:disabled) {
          transform: translateY(-3px);
          box-shadow: 0 12px 35px rgba(79, 70, 229, 0.4);
        }
        
        .button-success {
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          box-shadow: 0 4px 20px rgba(16, 185, 129, 0.25);
        }
        
        .button-success:hover:not(:disabled) {
          transform: translateY(-3px);
          box-shadow: 0 12px 35px rgba(16, 185, 129, 0.4);
        }
        
        .button-outline {
          background: transparent;
          color: ${isDarkMode ? '#a855f7' : '#4f46e5'};
          border: 2px solid ${isDarkMode ? '#a855f7' : '#4f46e5'};
        }
        
        .button-outline:hover {
          background: ${isDarkMode ? '#a855f7' : '#4f46e5'};
          color: white;
        }
        
        .button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none !important;
          box-shadow: none !important;
        }
        
        .alert {
          padding: 15px 20px;
          border-radius: 12px;
          margin-bottom: 20px;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 10px;
          animation: slideIn 0.3s ease;
        }
        
        .alert-success {
          background: #ecfdf5;
          color: #065f46;
          border: 1px solid #10b981;
        }
        
        .alert-error {
          background: #fef2f2;
          color: #991b1b;
          border: 1px solid #ef4444;
        }
        
        .loading-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid #ffffff;
          border-top: 2px solid transparent;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        
        .suggested-prompts {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }
        
        .prompt-chip {
          padding: 8px 16px;
          background: ${isDarkMode ? 
            'rgba(168, 85, 247, 0.15)' : 
            'rgba(224, 231, 255, 0.8)'
          };
          color: ${isDarkMode ? '#c084fc' : '#3730a3'};
          border-radius: 25px;
          font-size: 13px;
          cursor: pointer;
          transition: all 0.3s ease;
          border: 1px solid ${isDarkMode ? 'rgba(168, 85, 247, 0.3)' : 'rgba(79, 70, 229, 0.2)'};
          font-weight: 500;
        }
        
        .prompt-chip:hover {
          background: ${isDarkMode ? 
            'rgba(168, 85, 247, 0.25)' : 
            'rgba(199, 210, 254, 0.9)'
          };
          transform: translateY(-2px);
          box-shadow: 0 4px 12px ${isDarkMode ? 
            'rgba(168, 85, 247, 0.2)' : 
            'rgba(79, 70, 229, 0.15)'
          };
        }
        
        .footer {
          text-align: center;
          padding: 25px;
          color: ${isDarkMode ? '#94a3b8' : '#6b7280'};
          font-size: 14px;
          border-top: 1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'};
        }
        
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          animation: fadeIn 0.3s ease;
        }
        
        .modal {
          background: ${isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'white'};
          border-radius: 24px;
          padding: 35px;
          max-width: 520px;
          width: 90%;
          max-height: 85vh;
          overflow-y: auto;
          box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25);
          animation: slideUp 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
          border: 1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'};
        }
        
        .modal-header {
          text-align: center;
          margin-bottom: 20px;
        }
        
        .modal-title {
          font-size: 1.6rem;
          font-weight: 800;
          margin-bottom: 10px;
          color: ${isDarkMode ? '#f1f5f9' : '#1f2937'};
        }
        
        .modal-message {
          font-size: 1.1rem;
          color: ${isDarkMode ? '#cbd5e1' : '#4b5563'};
          margin-bottom: 18px;
        }
        
        .modal-details {
          background: #f9fafb;
          padding: 15px;
          border-radius: 10px;
          border-left: 4px solid #e5e7eb;
          font-size: 14px;
          color: #6b7280;
          margin-bottom: 20px;
          word-break: break-word;
        }
        
        .modal-details.success {
          background: #ecfdf5;
          border-left-color: #10b981;
          color: #065f46;
        }
        
        .modal-details.error {
          background: #fef2f2;
          border-left-color: #ef4444;
          color: #991b1b;
        }
        
        .modal-details.loading {
          background: #eff6ff;
          border-left-color: #3b82f6;
          color: #1e40af;
        }
        
        .modal-actions {
          display: flex;
          gap: 12px;
          justify-content: center;
          flex-wrap: wrap;
        }
        
        .modal-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 15px;
          padding: 20px;
        }
        
        .modal-loading-spinner {
          width: 40px;
          height: 40px;
          border: 3px solid #e5e7eb;
          border-top: 3px solid #4f46e5;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        
        .close-button {
          position: absolute;
          top: 15px;
          right: 15px;
          background: none;
          border: none;
          font-size: 24px;
          cursor: pointer;
          color: #9ca3af;
          transition: color 0.2s ease;
          width: 30px;
          height: 30px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .close-button:hover {
          color: #4b5563;
        }
        
        .theme-toggle {
          position: fixed;
          top: 20px;
          left: 20px;
          background: ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'};
          border: none;
          width: 50px;
          height: 50px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.3s ease;
          backdrop-filter: blur(10px);
          z-index: 1000;
          font-size: 20px;
        }
        
        .theme-toggle:hover {
          background: ${isDarkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'};
          transform: scale(1.1);
        }
        
        .toast {
          position: fixed;
          top: 20px;
          right: 20px;
          background: ${isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.95)'};
          color: ${isDarkMode ? '#f1f5f9' : '#1f2937'};
          padding: 16px 24px;
          border-radius: 12px;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
          z-index: 1001;
          animation: slideInRight 0.3s ease, slideOutRight 0.3s ease 2.7s forwards;
          backdrop-filter: blur(10px);
          border: 1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'};
          font-weight: 500;
        }
        
        .stats-card {
          display: flex;
          gap: 20px;
          margin-top: 15px;
          flex-wrap: wrap;
        }
        
        .stat-item {
          background: ${isDarkMode ? 'rgba(99, 102, 241, 0.1)' : 'rgba(79, 70, 229, 0.05)'};
          padding: 12px 16px;
          border-radius: 12px;
          border: 1px solid ${isDarkMode ? 'rgba(99, 102, 241, 0.2)' : 'rgba(79, 70, 229, 0.1)'};
          flex: 1;
          min-width: 120px;
        }
        
        .stat-label {
          font-size: 12px;
          color: ${isDarkMode ? '#94a3b8' : '#6b7280'};
          text-transform: uppercase;
          font-weight: 600;
          letter-spacing: 0.5px;
        }
        
        .stat-value {
          font-size: 18px;
          font-weight: 700;
          color: ${isDarkMode ? '#e2e8f0' : '#1f2937'};
          margin-top: 2px;
        }
        
        .feature-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          margin-left: 10px;
        }
        
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        
        @keyframes slideOutRight {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(100%);
            opacity: 0;
          }
        }
        
        @media (max-width: 768px) {
          .container {
            padding: 10px;
          }
          
          .content {
            padding: 20px;
          }
          
          .header h1 {
            font-size: 2rem;
          }
          
          .progress-bar {
            flex-direction: column;
            gap: 10px;
          }
          
          .progress-line {
            display: none;
          }
          
          .modal {
            width: 95%;
            padding: 20px;
          }
          
          .modal-title {
            font-size: 1.3rem;
          }
          
          .stats-card {
            gap: 10px;
          }
          
          .stat-item {
            min-width: 100px;
          }
        }
      `}</style>

      <div className="container">
        {/* Theme Toggle Button */}
        <button className="theme-toggle" onClick={() => setIsDarkMode(!isDarkMode)}>
          {isDarkMode ? '☀️' : '🌙'}
        </button>

        {/* Toast Notification */}
        {showToast && (
          <div className="toast">
            {toastMessage}
          </div>
        )}

        <div className="card">
          <div className="header">
            <div className="header-content">
              <h1>🤖 AI Meeting Summarizer</h1>
              <p>Transform your meeting notes into actionable insights</p>
              <div className="feature-badge">
                <span>✨</span>
                Powered by Groq AI
              </div>
            </div>
          </div>

          <div className="content">
            {/* Progress Bar */}
            <div className="progress-bar">
              <div className="progress-line">
                <div className="progress-fill" style={{ width: `${((currentStep - 1) / 3) * 100}%` }}></div>
              </div>
              <div className={`progress-step ${currentStep >= 1 ? (currentStep > 1 ? 'completed' : 'active') : 'inactive'}`}>1</div>
              <div className={`progress-step ${currentStep >= 2 ? (currentStep > 2 ? 'completed' : 'active') : 'inactive'}`}>2</div>
              <div className={`progress-step ${currentStep >= 3 ? (currentStep > 3 ? 'completed' : 'active') : 'inactive'}`}>3</div>
              <div className={`progress-step ${currentStep >= 4 ? 'active' : 'inactive'}`}>4</div>
            </div>

            {/* Message Alert */}
            {message && (
              <div className={`alert ${message.includes('Error') || message.includes('Failed') || message.includes('❌') ? 'alert-error' : 'alert-success'}`}>
                {message}
              </div>
            )}

            {/* Step 1: Upload Transcript */}
            <div className={`section ${currentStep === 1 ? 'active' : ''}`}>
              <h3>
                <span className="step-number">1</span>
                Upload Meeting Transcript
              </h3>
              <div className="file-upload">
                <input
                  type="file"
                  accept=".txt"
                  onChange={handleFileUpload}
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="file-upload-label">
                  📁 Choose File
                </label>
              </div>
              <textarea
                className="textarea"
                placeholder="Or paste your meeting transcript here..."
                value={transcript}
                onChange={(e) => {
                  setTranscript(e.target.value);
                  updateWordCount(e.target.value);
                  if (e.target.value.trim()) setCurrentStep(2);
                }}
                rows={8}
              />
              {transcript && (
                <div className="stats-card">
                  <div className="stat-item">
                    <div className="stat-label">Words</div>
                    <div className="stat-value">{wordCount.toLocaleString()}</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-label">Read Time</div>
                    <div className="stat-value">{estimatedReadTime} min</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-label">Characters</div>
                    <div className="stat-value">{transcript.length.toLocaleString()}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Custom Prompt */}
            <div className={`section ${currentStep === 2 ? 'active' : ''}`}>
              <h3>
                <span className="step-number">2</span>
                Customize Summary Style (Optional)
              </h3>
              <input
                type="text"
                className="input"
                placeholder="e.g., 'Summarize in bullet points for executives'"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
              />
              <div className="suggested-prompts">
                {[
                  'Summarize in bullet points for executives',
                  'Highlight only action items and deadlines',
                  'Extract key decisions made',
                  'Focus on technical discussions',
                  'Create timeline of events'
                ].map((prompt, index) => (
                  <div
                    key={index}
                    className="prompt-chip"
                    onClick={() => setCustomPrompt(prompt)}
                  >
                    {prompt}
                  </div>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            {currentStep >= 2 && (
              <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                <button
                  onClick={generateSummary}
                  disabled={isGenerating || !transcript.trim()}
                  className="button button-primary"
                  style={{ fontSize: '18px', padding: '18px 36px' }}
                >
                  {isGenerating ? (
                    <>
                      <div className="loading-spinner"></div>
                      Generating Summary...
                    </>
                  ) : (
                    <>
                      ✨ Generate Summary
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Step 3: Generated Summary */}
            {summary && (
              <div className={`section ${currentStep === 4 ? 'active' : ''}`}>
                <h3>
                  <span className="step-number">3</span>
                  Generated Summary (Editable)
                </h3>
                <textarea
                  className="textarea"
                  value={editableSummary}
                  onChange={(e) => {
                    setEditableSummary(e.target.value);
                    updateWordCount(e.target.value);
                  }}
                  rows={12}
                />
                {editableSummary && (
                  <div className="stats-card">
                    <div className="stat-item">
                      <div className="stat-label">Summary Words</div>
                      <div className="stat-value">{wordCount.toLocaleString()}</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-label">Read Time</div>
                      <div className="stat-value">{estimatedReadTime} min</div>
                    </div>
                    <div className="stat-item">
                      <div className="stat-label">Characters</div>
                      <div className="stat-value">{editableSummary.length.toLocaleString()}</div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 4: Share via Email */}
            {summary && (
              <div className="section">
                <h3>
                  <span className="step-number">4</span>
                  Share via Email
                </h3>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter recipient email addresses (comma-separated)"
                  value={emailRecipients}
                  onChange={(e) => setEmailRecipients(e.target.value)}
                  style={{ marginBottom: '15px' }}
                />
                <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
                  <button
                    onClick={sendEmail}
                    disabled={isSending || !editableSummary.trim() || !emailRecipients.trim()}
                    className="button button-success"
                  >
                    {isSending ? (
                      <>
                        <div className="loading-spinner"></div>
                        Sending Email...
                      </>
                    ) : (
                      <>
                        📧 Send Email
                      </>
                    )}
                  </button>
                  <button
                    onClick={resetApp}
                    className="button button-outline"
                  >
                    🔄 Start Over
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="footer">
            Powered by Groq AI • Built with Next.js
          </div>
        </div>

        {/* Email Modal */}
        {showEmailModal && (
          <div className="modal-overlay" onClick={closeEmailModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <button className="close-button" onClick={closeEmailModal}>
                ×
              </button>
              
              <div className="modal-header">
                <h2 className="modal-title">{emailModalContent.title}</h2>
                <p className="modal-message">{emailModalContent.message}</p>
              </div>

              {emailModalContent.type === 'loading' ? (
                <div className="modal-loading">
                  <div className="modal-loading-spinner"></div>
                  <span>Please wait...</span>
                </div>
              ) : (
                <>
                  {emailModalContent.details && (
                    <div className={`modal-details ${emailModalContent.type}`}>
                      {emailModalContent.details}
                    </div>
                  )}
                  
                  <div className="modal-actions">
                    <button 
                      className="button button-primary" 
                      onClick={closeEmailModal}
                    >
                      {emailModalContent.type === 'success' ? '🎉 Great!' : 'OK'}
                    </button>
                    
                    {emailModalContent.type === 'error' && (
                      <button 
                        className="button button-outline" 
                        onClick={() => {
                          closeEmailModal();
                          // Optionally scroll to email section or focus email input
                        }}
                      >
                        Try Again
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}