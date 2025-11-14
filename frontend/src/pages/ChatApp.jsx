import React, { useState, useEffect, useRef } from 'react';
import { Phone, RefreshCw, MoreVertical, Paperclip, Smile, Send, Check, CheckCheck, Search, Plus, Loader2, X, Image as ImageIcon, FileText, Video, Music } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatApp = () => {
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [activeTab, setActiveTab] = useState('Active');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingMoreMessages, setLoadingMoreMessages] = useState(false);
  const [showAttachmentPopup, setShowAttachmentPopup] = useState(false);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const [nextContactsPage, setNextContactsPage] = useState(null);
  const [nextMessagesPage, setNextMessagesPage] = useState(null);
  const [isLoadingMoreContacts, setIsLoadingMoreContacts] = useState(false);

  // Fetch ALL contacts by following pagination
  const fetchAllContacts = async () => {
    setLoading(true);
    try {
      let allContacts = [];
      let currentPage = 1;
      let hasMore = true;

      while (hasMore) {
        const response = await axios.get(`${API}/chat-contacts?page=${currentPage}`);
        const data = response.data.data;
        
        if (data.data && data.data.length > 0) {
          allContacts = [...allContacts, ...data.data];
        }
        
        // Check if there's a next page
        if (data.next_page_url) {
          currentPage++;
        } else {
          hasMore = false;
        }
      }
      
      setContacts(allContacts);
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllContacts();
  }, []);

  // Fetch messages for selected contact
  const fetchMessages = async (waId, page = 1) => {
    setLoadingMessages(true);
    try {
      // Encode WhatsApp ID to base64
      const encodedWaId = btoa(waId);
      const response = await axios.get(`${API}/contact-chat/${encodedWaId}?page=${page}`);
      const data = response.data.data;
      
      if (data.data && data.data.length > 0) {
        // Messages come newest first, reverse to show oldest at top
        setMessages(data.data.reverse());
        setNextMessagesPage(data.next_page_url);
      } else {
        setMessages([]);
        setNextMessagesPage(null);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    if (selectedContact) {
      fetchMessages(selectedContact.wa_id);
    }
  }, [selectedContact]);

  // Scroll to bottom when messages load
  useEffect(() => {
    if (messages.length > 0 && !loadingMessages && chatContainerRef.current) {
      // Scroll to bottom on initial load
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, loadingMessages]);

  // Handle scroll for infinite scroll (load older messages from top)
  const handleScroll = async (e) => {
    const container = e.target;
    
    // Check if scrolled to top
    if (container.scrollTop === 0 && nextMessagesPage && !loadingMoreMessages) {
      setLoadingMoreMessages(true);
      
      const previousScrollHeight = container.scrollHeight;
      
      try {
        // Extract page number from next_page_url
        const url = new URL(nextMessagesPage);
        const pageParam = url.searchParams.get('page');
        
        if (pageParam && selectedContact) {
          const encodedWaId = btoa(selectedContact.wa_id);
          const response = await axios.get(`${API}/contact-chat/${encodedWaId}?page=${pageParam}`);
          const data = response.data.data;
          
          if (data.data && data.data.length > 0) {
            // Prepend older messages
            setMessages(prev => [...data.data.reverse(), ...prev]);
            setNextMessagesPage(data.next_page_url);
            
            // Maintain scroll position
            setTimeout(() => {
              const newScrollHeight = container.scrollHeight;
              container.scrollTop = newScrollHeight - previousScrollHeight;
            }, 0);
          }
        }
      } catch (error) {
        console.error('Error loading more messages:', error);
      } finally {
        setLoadingMoreMessages(false);
      }
    }
  };

  useEffect(() => {
    // Scroll to bottom when messages change
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const getInitials = (name) => {
    if (!name) return '?';
    return name.charAt(0).toUpperCase();
  };

  const getAvatarColor = (waId) => {
    const colors = ['#7c3aed', '#2563eb', '#059669', '#dc2626', '#ea580c'];
    const index = parseInt(waId?.slice(-1) || '0') % colors.length;
    return colors[index];
  };

  const formatTime = (time) => {
    return time?.substring(0, 5) || '';
  };

  const renderMessageStatus = (status) => {
    if (status === '3') {
      return <CheckCheck className="w-4 h-4 text-blue-400" />;
    } else if (status === '1') {
      return <Check className="w-4 h-4 text-gray-400" />;
    }
    return null;
  };

  const filteredContacts = contacts.filter(contact => 
    contact.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.wa_id?.includes(searchQuery)
  );

  // Attachment popup component
  const AttachmentPopup = () => {
    if (!showAttachmentPopup) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center" onClick={() => setShowAttachmentPopup(false)}>
        <div className="bg-white rounded-lg shadow-xl p-6 w-80" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Attach File</h3>
            <button onClick={() => setShowAttachmentPopup(false)} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="space-y-2">
            <button className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left">
              <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                <ImageIcon className="w-5 h-5 text-purple-600" />
              </div>
              <span className="text-gray-700 font-medium">Photos & Videos</span>
            </button>
            
            <button className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-gray-700 font-medium">Document</span>
            </button>
            
            <button className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <Video className="w-5 h-5 text-red-600" />
              </div>
              <span className="text-gray-700 font-medium">Camera</span>
            </button>
            
            <button className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left">
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                <Music className="w-5 h-5 text-orange-600" />
              </div>
              <span className="text-gray-700 font-medium">Audio</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <AttachmentPopup />
      <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Left Sidebar */}
      <div className={`w-full md:w-80 bg-white border-r border-gray-200 flex flex-col ${selectedContact ? 'hidden md:flex' : 'flex'}`}>
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-lg font-semibold text-gray-800">Contacts <span className="text-gray-500 text-sm">(17)</span></h1>
            <button className="flex items-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-full text-sm font-medium transition-colors">
              <Plus className="w-4 h-4" />
              New Contact
            </button>
          </div>
          
          {/* Tabs */}
          <div className="flex gap-2 mb-4">
            {['Active', 'Requesting', 'Intervent'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-teal-700 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search or start new chat"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Contacts List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 text-teal-700 animate-spin" />
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-gray-500">
              No contacts found
            </div>
          ) : (
            filteredContacts.map((contact) => (
            <div
              key={contact.wa_id}
              onClick={() => setSelectedContact(contact)}
              className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 transition-colors border-b border-gray-100 ${
                selectedContact?.wa_id === contact.wa_id ? 'bg-gray-50' : ''
              }`}
            >
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg flex-shrink-0"
                style={{ backgroundColor: getAvatarColor(contact.wa_id) }}
              >
                {getInitials(contact.name)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <h3 className="font-medium text-gray-900 truncate">{contact.name || 'Unknown'}</h3>
                  {contact.is_saved_contact && <span className="text-yellow-500">⚠️</span>}
                </div>
                <p className="text-sm text-gray-500 truncate">No message</p>
              </div>
            </div>
          ))
          )}
        </div>

        {/* Connection Status */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-gray-700">Connected</span>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className={`flex-1 flex flex-col ${!selectedContact ? 'hidden md:flex' : 'flex'}`}>
        {selectedContact ? (
          <>
            {/* Chat Header */}
            <div className="bg-white border-b border-gray-200 px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setSelectedContact(null)}
                  className="md:hidden p-2 hover:bg-gray-100 rounded-full transition-colors mr-2"
                >
                  <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                  style={{ backgroundColor: getAvatarColor(selectedContact.wa_id) }}
                >
                  {getInitials(selectedContact.name)}
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900 text-sm md:text-base">{selectedContact.name || 'Unknown'} {selectedContact.is_saved_contact && '⚠️'}</h2>
                  <p className="text-xs md:text-sm text-gray-500">{selectedContact.wa_id}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 md:gap-3">
                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors hidden md:block">
                  <Phone className="w-5 h-5 text-gray-600" />
                </button>
                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <RefreshCw className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                </button>
                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <MoreVertical className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div 
              ref={chatContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-4 md:p-6"
              style={{ 
                backgroundImage: 'linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px)',
                backgroundSize: '100% 20px',
                backgroundColor: '#e5ddd5'
              }}
            >
              {loadingMoreMessages && (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-6 h-6 text-gray-600 animate-spin" />
                </div>
              )}
              {loadingMessages ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="w-8 h-8 text-teal-700 animate-spin" />
                </div>
              ) : (
              <div className="max-w-5xl mx-auto space-y-3">
                {messages.map((message, index) => (
                  <div
                    key={message.id}
                    className={`flex ${message.type === 'outgoing' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-md px-4 py-2 rounded-lg shadow-sm ${
                        message.type === 'outgoing'
                          ? 'bg-green-100 text-gray-800'
                          : 'bg-white text-gray-800'
                      }`}
                    >
                      {message.type === 'outgoing' && message.agent_id && (
                        <p className="text-xs text-green-700 font-medium mb-1">OWNER</p>
                      )}
                      <p className="text-sm break-words">{message.body}</p>
                      <div className="flex items-center justify-end gap-1 mt-1">
                        <span className="text-xs text-gray-500">{formatTime(message.time)}</span>
                        {message.type === 'outgoing' && renderMessageStatus(message.message_deliver)}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
              )}
            </div>

            {/* Message Input */}
            <div className="bg-white border-t border-gray-200 px-3 md:px-6 py-3">
              <div className="flex items-center gap-2 md:gap-3">
                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors hidden md:block">
                  <Smile className="w-6 h-6 text-gray-500" />
                </button>
                <button 
                  onClick={() => setShowAttachmentPopup(true)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <Paperclip className="w-5 h-5 md:w-6 md:h-6 text-gray-500" />
                </button>
                <input
                  type="text"
                  placeholder="Type a message"
                  disabled
                  className="flex-1 px-3 md:px-4 py-2 md:py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent cursor-not-allowed"
                />
                <button className="p-2 md:p-3 bg-teal-700 hover:bg-teal-800 text-white rounded-full transition-colors" disabled>
                  <Send className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center bg-white px-12 py-10 rounded-lg shadow-sm">
              <h2 className="text-2xl font-normal text-gray-800 mb-3">Welcome to WhatsApp Chat</h2>
              <p className="text-gray-500">Select a contact to start chatting</p>
            </div>
          </div>
        )}
      </div>
      </div>
    </>
  );
};

export default ChatApp;
