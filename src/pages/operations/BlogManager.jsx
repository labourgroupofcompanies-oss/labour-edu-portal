import React, { useState, useEffect, useMemo, useRef } from 'react';
import blogService from '../../services/blogService';
import broadcastService from '../../services/broadcastService';
import schoolNotificationService from '../../services/schoolNotificationService';
import platformNotificationService from '../../services/platformNotificationService';
import { useAuth } from '../../store/AuthContext';
import LogoPreloader from '../../components/common/LogoPreloader';

const CATEGORIES = [
  'GES Directives & Policy',
  'Administration',
  'Academics',
  'Curriculum & Assessment',
  'Examinations (BECE & WASSCE)',
  'Billing & Subscriptions',
  'User Guides',
  'Platform Updates',
  'Training & Tutorials',
  'Security & Compliance'
];

const TARGET_ROLES = [
  'All Users',
  'All Schools & Parents',
  'Headteacher',
  'Teacher',
  'Parent',
  'Super Admin'
];

const BADGES = [
  'Official Policy Guide',
  'Breaking Circular',
  'User Guide',
  'Admin Guide',
  'Teacher Guide',
  'Billing Guide',
  'Release Note',
  'Important Notice',
  'Tutorial'
];

const PRESET_TEMPLATES = [
  {
    id: 'ges_circular',
    name: 'GES Official Circular Breakdown',
    desc: 'Executive summary, school action checklist, and direct official government link box.',
    title: 'GES Management Circular: [Topic Name Here]',
    category: 'GES Directives & Policy',
    featured_badge: 'Official Policy Guide',
    target_role: 'All Schools & Parents',
    summary: 'A 2-minute plain-English breakdown of the latest official directive from Ghana Education Service for Basic Schools.',
    content: `# [Official Directive Headline]

## Executive Summary
A concise, 2-minute explanation of the key directive issued by Ghana Education Service and what it means for basic schools nationwide.

## Key Takeaways for Schools
- **For Headteachers:** Verify that all academic records and broadsheets comply with the updated assessment policies.
- **For Subject Teachers:** Ensure that continuous assessment marks (Class Exercises, Homework, Projects) are recorded promptly.
- **For Parents & Guardians:** Terminal report cards and attendance records can be monitored live via the Labour Edu Parent Portal.

---

> **Important Note:** District Education Directorates and Circuit Supervisors require all registered basic schools to finalize and lock terminal records before published deadlines.

---

## Official Verification & Reference Document
This simplified breakdown is prepared by the **Editorial Team** to assist schools in understanding national curriculum directives.

For the full official document, statutory tables, and signed government notices, please inspect the original official page:

**[View Original Directive on Ghana Education Service](https://ges.gov.gh)**
`
  },
  {
    id: 'system_manual',
    name: 'Step-by-Step Software User Manual',
    desc: 'How-to operational instructions with step numbers and troubleshooting tips.',
    title: 'How to [Perform Action Name] in Labour Edu',
    category: 'User Guides',
    featured_badge: 'Step-by-Step Manual',
    target_role: 'Headteacher',
    summary: 'Complete guide with clear action steps on how to configure, enter scores, or approve reports.',
    content: `# How to [Action Name]

## Overview
Learn how to quickly execute this action in your Labour Edu portal with zero errors.

## Prerequisites
Before starting, ensure that:
- You are logged in with appropriate administrative permissions.
- Your internet connection is active (or offline mode is enabled).

---

## Step-by-Step Action Guide

Step 1. Navigate to the desired module on your left navigation sidebar.

Step 2. Select the target Class, Term, and Academic Year.

Step 3. Fill in the required data fields or upload the approved digital signature file.

Step 4. Click **Save & Synchronize** to update records across the system.

---

> **Pro Tip:** You can use keyboard shortcuts (\`Tab\` and \`Enter\`) to rapidly move between score entry cells.

---

## Frequently Asked Questions (FAQ)

**Q: Can I edit marks after approving reports?**  
A: Yes, Headteachers can unlock reports from the **Reports & Broadsheet** panel at any time before publishing.
`
  },
  {
    id: 'curriculum_guide',
    name: 'Curriculum & Assessment Analysis',
    desc: 'Insightful pedagogical guide on SBC competencies, SBA weighting, and terminal grading.',
    title: 'Understanding the Standard-Based Curriculum Grading Policy',
    category: 'Curriculum & Assessment',
    featured_badge: 'Policy Breakdown',
    target_role: 'Teacher',
    summary: 'A practical analysis of the 30% School-Based Assessment and 70% Terminal Exam weighting for basic schools.',
    content: `# Understanding the Standard-Based Curriculum Grading Policy

## Background & Philosophy
The National Council for Curriculum and Assessment (NaCCA) Standard-Based Curriculum focuses on learner-centered competencies, continuous assessment, and remedial intervention.

## Assessment Weighting Breakdown

| Assessment Type | Weight (%) | Description |
| :--- | :---: | :--- |
| **Class Exercises & Homework** | 10% | Daily formative tasks |
| **Group Work & Projects** | 10% | Collaborative learning |
| **Mid-Term Test** | 10% | Summative progress check |
| **Terminal Examination** | 70% | End-of-term standardized test |
| **Total Score** | **100%** | Final composite grade |

---

## Core Competencies Evaluated
1. **Critical Thinking & Problem Solving**
2. **Digital & Numerical Literacy**
3. **Collaboration & Leadership**
4. **Cultural Identity & Global Citizenship**

---

> **Compliance Advisory:** Never combine continuous assessment marks with exam marks on a single column. Labour Edu computes weighted scores automatically according to GES standards.
`
  },
  {
    id: 'announcement',
    name: 'Platform Feature Release & Notice',
    desc: 'Product updates, improvements, and notifications for school administrators.',
    title: 'New Update: [Feature Name] is Now Live',
    category: 'Platform Updates',
    featured_badge: 'Release Note',
    target_role: 'All Users',
    summary: 'Discover what is new in the latest release of Labour Edu Report System and how it benefits your school.',
    content: `# New Feature Release: [Feature Name]

## What Is New?
We are excited to announce the release of our latest enhancement designed to make school report card management even faster and simpler.

## Key Highlights
- **Faster Score Sync:** Offline recording speeds improved by 40%.
- **Automated Broadcasts:** Instant alerts for staff and parents.
- **Enhanced Mobile UI:** Cleaner experience on all smartphones.

---

## How to Start Using It Today
Simply refresh your app or log into your school dashboard. The new tools are immediately active for all registered basic schools.
`
  }
];

const BlogManager = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Responsive viewport detection for mobile-first studio experience
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 900 : false
  );
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 900px)');
    const handleResize = (e) => {
      const mobile = e.matches;
      setIsMobile(mobile);
      if (mobile) {
        setEditorMode((prev) => (prev === 'split' ? 'write' : prev));
      }
    };
    setIsMobile(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handleResize);
      return () => mq.removeEventListener('change', handleResize);
    }
    mq.addListener(handleResize);
    return () => mq.removeListener(handleResize);
  }, []);

  // Modal and Editor states
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [editorMode, setEditorMode] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= 900 ? 'write' : 'split'
  ); // 'write' | 'split' | 'preview'
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Form State
  const initialFormState = {
    title: '',
    slug: '',
    category: 'GES Directives & Policy',
    target_role: 'All Schools & Parents',
    featured_badge: 'Official Policy Guide',
    read_time: '3 min read',
    author: user?.fullName || 'Labour Edu Editorial Desk',
    summary: '',
    content: '',
    cover_image: '',
    is_published: true,
    tags: ['GES', 'Policy'],
    official_source_url: '',
    official_source_name: 'Ghana Education Service (GES)',
    dispatch_broadcast: false
  };
  const [formData, setFormData] = useState(initialFormState);
  const [tagInput, setTagInput] = useState('');
  
  // Image Inserter Modal State
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imgModalData, setImgModalData] = useState({
    url: '',
    caption: '',
    align: 'center',
    width: '80%'
  });
  const [uploadingImg, setUploadingImg] = useState(false);
  const [imgUploadMeta, setImgUploadMeta] = useState(null);
  const [imgUploadError, setImgUploadError] = useState('');

  // Cover Image Upload State
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverUploadMeta, setCoverUploadMeta] = useState(null);
  const [coverUploadError, setCoverUploadError] = useState('');

  // Lock background page scroll while full-screen editor or image modal is open
  useEffect(() => {
    if (isEditorOpen || imageModalOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isEditorOpen, imageModalOpen]);

  // Upload inline article image to Supabase Storage as compressed WebP (NO base64)
  const handleImageFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setImgUploadError('Please select an image file (PNG, JPG, JPEG, WebP, GIF).');
      return;
    }

    setUploadingImg(true);
    setImgUploadError('');
    setImgUploadMeta(null);

    try {
      const result = await blogService.uploadBlogImage(file, { folder: 'articles' });
      const defaultCaption = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ').trim();
      setImgModalData(prev => ({
        ...prev,
        url: result.url,
        caption: prev.caption || defaultCaption
      }));
      setImgUploadMeta(result);
      showToast(`Image uploaded (${result.sizeKB} KB ${result.extension.toUpperCase()})`);
    } catch (err) {
      console.error('[BlogManager] Inline image upload error:', err);
      setImgUploadError(err.message || 'Could not upload image. Please check your internet connection and try again.');
    } finally {
      setUploadingImg(false);
    }
  };

  // Upload cover image to Supabase Storage as compressed WebP (NO base64)
  const handleCoverImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setCoverUploadError('Please select a valid image file (PNG, JPG, JPEG, WebP).');
      return;
    }

    setUploadingCover(true);
    setCoverUploadError('');
    setCoverUploadMeta(null);

    try {
      const result = await blogService.uploadBlogImage(file, { folder: 'covers' });
      setFormData(prev => ({ ...prev, cover_image: result.url }));
      setCoverUploadMeta(result);
      showToast(`Cover photo uploaded (${result.sizeKB} KB ${result.extension.toUpperCase()})`);
    } catch (err) {
      console.error('[BlogManager] Cover image upload error:', err);
      setCoverUploadError(err.message || 'Could not upload cover image. Please check your connection.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleConfirmInsertImage = () => {
    const rawUrl = imgModalData.url.trim();
    if (!rawUrl) {
      setImgUploadError('Please upload a photo from your device or paste an image URL.');
      return;
    }
    if (/^data:image\//i.test(rawUrl)) {
      setImgUploadError('Base64 images are disabled to keep posts fast and lightweight. Please upload the image file from your device instead.');
      return;
    }

    const caption = imgModalData.caption.trim() || 'Article illustration';
    const align = imgModalData.align || 'center';
    const width = imgModalData.width || '80%';
    const cleanUrl = normalizeImageUrl(rawUrl);

    // Use standard clean markdown for default center/80% so all external readers display clean alt text
    const hasCustomLayout = align !== 'center' || width !== '80%';
    const altText = hasCustomLayout ? `${caption} | ${align} | ${width}` : caption;
    const imageMarkdown = `\n![${altText}](${cleanUrl})\n`;
    insertMarkdown(imageMarkdown, '', '');

    setImageModalOpen(false);
    setImgModalData({ url: '', caption: '', align: 'center', width: '80%' });
    setImgUploadMeta(null);
    setImgUploadError('');
  };

  const textareaRef = useRef(null);

  // Fetch all posts
  const fetchPosts = async () => {
    setLoading(true);
    try {
      const data = await blogService.getAllPosts();
      setPosts(data || []);
    } catch (err) {
      console.error('Error fetching posts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4500);
  };

  // Auto-calculate word count and reading time
  const stats = useMemo(() => {
    const text = (formData.content || '').trim();
    if (!text) return { words: 0, readTime: '1 min read' };
    const words = text.split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return {
      words,
      readTime: `${minutes} min read`
    };
  }, [formData.content]);

  // Auto-generate slug from title
  const handleTitleChange = (e) => {
    const newTitle = e.target.value;
    const autoSlug = newTitle
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 60);

    setFormData(prev => ({
      ...prev,
      title: newTitle,
      slug: prev.slug === '' || prev.slug.startsWith('post-') || !editingPost ? autoSlug : prev.slug
    }));
  };

  // Insert markdown tag helper at cursor position without jumping or auto-scrolling
  const insertMarkdown = (prefix, suffix = '', placeholder = 'text') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart ?? 0;
    const end = textarea.selectionEnd ?? 0;
    const currentText = formData.content || '';
    const selectedText = currentText.substring(start, end) || placeholder;

    // Capture current scroll positions
    const textareaScrollTop = textarea.scrollTop;
    const parentPane = textarea.parentElement?.parentElement;
    const paneScrollTop = parentPane ? parentPane.scrollTop : 0;
    const windowScrollTop = window.scrollY || document.documentElement.scrollTop;

    const newText = currentText.substring(0, start) + prefix + selectedText + suffix + currentText.substring(end);
    setFormData(prev => ({ ...prev, content: newText }));

    // Restore focus and cursor with preventScroll
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        try {
          textareaRef.current.focus({ preventScroll: true });
          const newCursorPos = start + prefix.length + selectedText.length;
          textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
          textareaRef.current.scrollTop = textareaScrollTop;
          if (parentPane) {
            parentPane.scrollTop = paneScrollTop;
          }
          window.scrollTo(0, windowScrollTop);
        } catch (e) {}
      }
    });
  };

  // Apply a template
  const applyTemplate = (template) => {
    if (formData.content && !window.confirm('Apply this template? Your current editor text will be replaced.')) {
      return;
    }
    setFormData(prev => ({
      ...prev,
      title: template.title,
      slug: template.title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 55),
      category: template.category,
      featured_badge: template.featured_badge,
      target_role: template.target_role,
      summary: template.summary,
      content: template.content,
      read_time: '3 min read'
    }));
    showToast(`Template "${template.name}" applied successfully!`);
  };

  // Tag manipulation functions
  const handleAddTag = (rawTag) => {
    const clean = (rawTag || '').trim().replace(/^#/, '');
    if (!clean) return;
    if (formData.tags && formData.tags.some(t => t.toLowerCase() === clean.toLowerCase())) {
      setTagInput('');
      return;
    }
    setFormData(prev => ({
      ...prev,
      tags: [...(prev.tags || []), clean]
    }));
    setTagInput('');
  };

  const handleRemoveTag = (indexToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: (prev.tags || []).filter((_, idx) => idx !== indexToRemove)
    }));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag(tagInput);
    }
  };

  // Open modal for new post
  const handleOpenNew = () => {
    setEditingPost(null);
    setFormData(initialFormState);
    setTagInput('');
    setCoverUploadMeta(null);
    setCoverUploadError('');
    setEditorMode(isMobile ? 'write' : 'split');
    setMobileSettingsOpen(false);
    setIsEditorOpen(true);
  };

  // Open modal for editing
  const handleOpenEdit = (post) => {
    setEditingPost(post);
    setTagInput('');
    setCoverUploadMeta(null);
    setCoverUploadError('');
    setFormData({
      title: post.title || '',
      slug: post.slug || '',
      category: post.category || 'GES Directives & Policy',
      target_role: post.target_role || 'All Schools & Parents',
      featured_badge: post.featured_badge || 'Official Policy Guide',
      read_time: post.read_time || '3 min read',
      author: post.author || user?.fullName || 'Labour Edu Editorial Desk',
      summary: post.summary || '',
      content: post.content || '',
      cover_image: post.cover_image || '',
      is_published: post.is_published !== false,
      tags: Array.isArray(post.tags) ? post.tags : (typeof post.tags === 'string' && post.tags) ? post.tags.split(',').map(t => t.trim()).filter(Boolean) : ['GES', 'Education'],
      official_source_url: post.official_source_url || '',
      official_source_name: post.official_source_name || 'Ghana Education Service (GES)',
      dispatch_broadcast: false
    });
    setEditorMode(isMobile ? 'write' : 'split');
    setMobileSettingsOpen(false);
    setIsEditorOpen(true);
  };

  // Save post handler
  const handleSavePost = async (e) => {
    if (e) e.preventDefault();
    if (!formData.title.trim()) {
      alert('Please provide a post title.');
      return;
    }
    if (/^data:image\//i.test(formData.cover_image || '') || /!\[[^\]]*\]\(data:image\//i.test(formData.content || '')) {
      alert('Base64 images cannot be saved directly. Please upload images using the Upload button so they are stored as lightweight WebP files.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        read_time: stats.readTime
      };

      let savedPost;
      if (editingPost?.id) {
        savedPost = await blogService.updatePost(editingPost.id, payload);
        showToast('Blog post updated successfully!');
      } else {
        savedPost = await blogService.createPost(payload);
        showToast('New blog post published successfully!');
      }

      // Trigger Instant Portal & Platform Notifications if published
      if (savedPost && savedPost.is_published !== false) {
        try {
          // 1. School Notification for Headteachers, Teachers, and Parents
          schoolNotificationService.addNotification({
            id: `blog_post_${savedPost.id}_${Date.now()}`,
            title: `New Blog Post: ${savedPost.title}`,
            message: savedPost.summary || 'A new educational guide & article has just been published on Labour Edu.',
            category: 'blog',
            actionUrl: `/blog/${savedPost.slug || savedPost.id}`,
            actionLabel: 'Read Blog Post',
            severity: 'info'
          }, true, true);

          // 2. Super Admin Platform Notification
          platformNotificationService.addNotification({
            id: `blog_admin_${savedPost.id}_${Date.now()}`,
            title: `New Article Published: ${savedPost.title}`,
            message: `Category: ${savedPost.category || 'General'} • Target: ${savedPost.target_role || 'All'}`,
            category: 'blog',
            actionUrl: `/platform/operations/blog`,
            actionLabel: 'Manage Article',
            severity: 'info'
          }, true, true);
        } catch (notifErr) {
          console.warn('[BlogManager] Notification dispatch note:', notifErr);
        }
      }

      // Optional Broadcast Banner Dispatch
      if (formData.dispatch_broadcast && savedPost && savedPost.is_published !== false) {
        try {
          await broadcastService.createBroadcast({
            title: savedPost.title,
            content: savedPost.summary || 'Read the latest educational update and guide on Labour Edu.',
            targetAudience: 'all',
            severity: 'info',
            bannerEnabled: true,
            modalEnabled: false,
            actionUrl: `/blog/${savedPost.slug || savedPost.id}`,
            actionLabel: 'Read Blog Guide',
            blogUrl: `/blog/${savedPost.slug || savedPost.id}`,
            blogTitle: savedPost.title
          });
        } catch (bErr) {
          console.warn('Broadcast dispatch note:', bErr);
        }
      }

      setIsEditorOpen(false);
      fetchPosts();
    } catch (err) {
      console.error('Error saving post:', err);
      alert('Could not save post. Check console for details.');
    } finally {
      setSaving(false);
    }
  };

  // Delete post handler
  const handleDeletePost = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this post?')) return;
    try {
      await blogService.deletePost(id);
      showToast('Post removed successfully.');
      fetchPosts();
    } catch (err) {
      console.error('Error deleting post:', err);
      alert('Could not delete post.');
    }
  };

  // Copy public link
  const handleCopyLink = (post) => {
    const url = `${window.location.origin}/blog/${post.slug || post.id}`;
    navigator.clipboard.writeText(url);
    showToast(`Copied public URL: ${url}`);
  };

  // Format inline markdown (Bold, Italic, Code, Links)
  const formatInlineText = (text) => {
    if (!text) return null;
    const parts = [];
    const regex = /(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(`([^`]+)`)|(\[([^\]]+)\]\(([^)]+)\))/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }

      if (match[1]) {
        // Bold
        parts.push(<strong key={match.index} style={{ color: '#09090b', fontWeight: 800 }}>{match[2]}</strong>);
      } else if (match[3]) {
        // Italic
        parts.push(<em key={match.index}>{match[4]}</em>);
      } else if (match[5]) {
        // Inline code
        parts.push(
          <code key={match.index} style={{ background: '#F1F5F9', color: '#0F172A', padding: '0.15rem 0.35rem', borderRadius: '4px', fontSize: '0.85em', fontFamily: 'monospace' }}>
            {match[6]}
          </code>
        );
      } else if (match[7]) {
        // Link
        parts.push(
          <a key={match.index} href={match[9]} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'underline' }}>
            {match[8]}
          </a>
        );
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }
    return parts.length > 0 ? parts : text;
  };

  // Helper to normalize image URLs (converting Google Drive, Dropbox, etc. to direct image CDNs)
  const normalizeImageUrl = (url) => {
    if (!url || typeof url !== 'string') return url;
    const trimmed = url.trim();

    // 1. Google Drive URLs
    const driveMatch1 = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (driveMatch1 && driveMatch1[1]) {
      return `https://lh3.googleusercontent.com/d/${driveMatch1[1]}`;
    }
    const driveMatch2 = trimmed.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/);
    if (driveMatch2 && driveMatch2[1]) {
      return `https://lh3.googleusercontent.com/d/${driveMatch2[1]}`;
    }
    const driveMatch3 = trimmed.match(/drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/);
    if (driveMatch3 && driveMatch3[1]) {
      return `https://lh3.googleusercontent.com/d/${driveMatch3[1]}`;
    }

    // 2. Dropbox URLs
    if (trimmed.includes('dropbox.com')) {
      return trimmed.replace(/[?&]dl=0/, '?raw=1').replace('www.dropbox.com', 'dl.dropboxusercontent.com');
    }

    return trimmed;
  };

  // Complete Markdown Parser & Renderer with full Table support
  const renderMarkdown = (text) => {
    if (!text) return <p style={{ color: '#94A3B8', fontStyle: 'italic' }}>Live preview will appear here as you type...</p>;

    const lines = text.split('\n');
    const elements = [];
    let i = 0;

    while (i < lines.length) {
      const rawLine = lines[i];
      const line = rawLine.trim();

      // 1. Markdown Table Parser
      if (line.startsWith('|') && (line.endsWith('|') || line.includes('|', 1))) {
        const tableLines = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          tableLines.push(lines[i].trim());
          i++;
        }

        if (tableLines.length >= 2) {
          const headerCells = tableLines[0].split('|').slice(1, -1).map(c => c.trim());
          let alignments = [];
          let dataStartIdx = 1;

          if (tableLines[1].includes('---') || tableLines[1].includes('-')) {
            const sepCells = tableLines[1].split('|').slice(1, -1).map(c => c.trim());
            alignments = sepCells.map(c => {
              if (c.startsWith(':') && c.endsWith(':')) return 'center';
              if (c.endsWith(':')) return 'right';
              return 'left';
            });
            dataStartIdx = 2;
          }

          const rows = [];
          for (let r = dataStartIdx; r < tableLines.length; r++) {
            const cells = tableLines[r].split('|').slice(1, -1).map(c => c.trim());
            if (cells.length > 0) rows.push(cells);
          }

          elements.push(
            <div key={`table-${i}`} style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', margin: '1.25rem 0', borderRadius: '12px', border: '1.5px solid #CBD5E1', boxShadow: '0 2px 10px rgba(0,0,0,0.03)', background: '#FFFFFF' }}>
              <table style={{ width: '100%', minWidth: isMobile ? '420px' : '650px', borderCollapse: 'collapse', textAlign: 'left', fontSize: isMobile ? '0.8rem' : '0.86rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #CBD5E1' }}>
                    {headerCells.map((th, thIdx) => (
                      <th
                        key={thIdx}
                        style={{
                          padding: '0.7rem 0.9rem',
                          fontWeight: 800,
                          color: '#0F172A',
                          textAlign: alignments[thIdx] || 'left',
                          borderRight: thIdx < headerCells.length - 1 ? '1px solid #E2E8F0' : 'none'
                        }}
                      >
                        {formatInlineText(th)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      style={{
                        background: rIdx % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                        borderBottom: rIdx < rows.length - 1 ? '1px solid #E2E8F0' : 'none'
                      }}
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          style={{
                            padding: '0.65rem 0.9rem',
                            color: '#334155',
                            textAlign: alignments[cIdx] || 'left',
                            borderRight: cIdx < row.length - 1 ? '1px solid #E2E8F0' : 'none',
                            lineHeight: 1.5
                          }}
                        >
                          {formatInlineText(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
          continue;
        }
      }

      // 2. Fenced Code Block: ```
      if (line.startsWith('```')) {
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length && lines[i].trim().startsWith('```')) {
          i++; // skip closing ```
        }
        elements.push(
          <pre key={`code-${i}`} style={{ background: '#0F172A', color: '#38BDF8', padding: '1rem 1.25rem', borderRadius: '12px', overflowX: 'auto', fontSize: '0.85rem', lineHeight: 1.6, margin: '1.25rem 0', fontFamily: 'monospace' }}>
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
        continue;
      }

      // 3. H1 Title
      if (/^#\s+/.test(line)) {
        elements.push(
          <h1 key={`h1-${i}`} style={{ fontSize: '1.65rem', fontWeight: 900, marginTop: '1.4rem', marginBottom: '0.6rem', color: '#09090B', fontFamily: 'Outfit, sans-serif', borderBottom: '2px solid #E2E8F0', paddingBottom: '0.4rem', letterSpacing: '-0.01em' }}>
            {formatInlineText(line.replace(/^#\s+/, ''))}
          </h1>
        );
        i++;
        continue;
      }

      // 4. H2 Subheading
      if (/^##\s+/.test(line)) {
        elements.push(
          <h2 key={`h2-${i}`} style={{ fontSize: '1.3rem', fontWeight: 800, marginTop: '1.2rem', marginBottom: '0.5rem', color: '#0F172A', fontFamily: 'Outfit, sans-serif' }}>
            {formatInlineText(line.replace(/^##\s+/, ''))}
          </h2>
        );
        i++;
        continue;
      }

      // 5. H3 Subheading
      if (/^###\s+/.test(line)) {
        elements.push(
          <h3 key={`h3-${i}`} style={{ fontSize: '1.08rem', fontWeight: 700, marginTop: '1rem', marginBottom: '0.4rem', color: '#1E293B' }}>
            {formatInlineText(line.replace(/^###\s+/, ''))}
          </h3>
        );
        i++;
        continue;
      }

      // 6. Horizontal Divider
      if (line === '---' || line === '***') {
        elements.push(<hr key={`hr-${i}`} style={{ border: 'none', borderTop: '1px solid #E2E8F0', margin: '1.25rem 0' }} />);
        i++;
        continue;
      }

      // 7. Images: ![alt text](url) or ![alt | align | size](url)
      const imgMatch = line.match(/^!\[(.*?)\]\((.*?)\)$/);
      if (imgMatch) {
        const rawAlt = imgMatch[1] || '';
        const rawSrc = imgMatch[2];
        const src = normalizeImageUrl(rawSrc);
        const parts = rawAlt.split('|').map(p => p.trim());
        const caption = parts[0] || '';
        const align = parts.find(p => ['left', 'right', 'center', 'full'].includes(p.toLowerCase())) || 'center';
        const width = parts.find(p => /^\d+(%|px|rem|em|vw)$/.test(p) || ['small', 'medium', 'large', 'full'].includes(p.toLowerCase())) || (align === 'full' ? '100%' : '100%');

        const widthStyle = width === 'small' ? '320px' : width === 'medium' ? '540px' : width === 'large' ? '760px' : width === 'full' ? '100%' : width;

        elements.push(
          <figure
            key={`img-${i}`}
            style={{
              margin: isMobile ? '1.15rem auto' : (align === 'left' ? '1.25rem auto 1.25rem 0' : align === 'right' ? '1.25rem 0 1.25rem auto' : '1.5rem auto'),
              textAlign: isMobile ? 'center' : (align === 'left' ? 'left' : align === 'right' ? 'right' : 'center'),
              maxWidth: isMobile ? '100%' : widthStyle,
              width: '100%'
            }}
          >
            <img
              src={src}
              alt={caption || 'Article illustration'}
              style={{
                width: '100%',
                maxHeight: '500px',
                objectFit: 'contain',
                borderRadius: '14px',
                border: '1px solid #E2E8F0',
                boxShadow: '0 6px 22px rgba(0, 0, 0, 0.08)',
                display: 'inline-block',
                background: '#FAFAFA'
              }}
              onError={(e) => {
                e.currentTarget.onerror = null;
                if (src.includes('lh3.googleusercontent.com/d/')) {
                  const id = src.split('/d/')[1];
                  e.currentTarget.src = `https://drive.google.com/uc?export=view&id=${id}`;
                }
              }}
            />
            {caption && (
              <figcaption style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '0.45rem', textAlign: 'center', fontStyle: 'italic', fontWeight: 500 }}>
                <i className="fas fa-camera" style={{ marginRight: '5px', fontSize: '0.74rem', opacity: 0.7 }}></i>
                {caption}
              </figcaption>
            )}
          </figure>
        );
        i++;
        continue;
      }

      // 8. Official Verification Box
      if (line.includes('Official Verification & Reference Document') || line.includes('View Original Directive')) {
        elements.push(
          <div key={`verif-${i}`} style={{ background: '#F8FAFC', border: '1.5px solid #CBD5E1', borderLeft: '5px solid #2563EB', borderRadius: '12px', padding: '1rem 1.2rem', margin: '1rem 0' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
              🏛️ Official Government Source Document
            </div>
            <div style={{ color: '#0F172A', fontWeight: 700 }}>
              {formatInlineText(line)}
            </div>
          </div>
        );
        i++;
        continue;
      }

      // 9. Callout Alert: Note, Tip, Warning, Info
      if (/^>\s*/.test(line) || /^(Note|Tip|Important|Warning):\s*/i.test(line)) {
        const clean = line.replace(/^>\s*/, '');
        let alertBg = '#EFF6FF', alertBorder = '#BFDBFE', alertColor = '#1E40AF', icon = 'fa-info-circle';

        if (clean.toLowerCase().includes('warning') || clean.toLowerCase().includes('advisory') || /^Warning:/i.test(line)) {
          alertBg = '#FEF2F2'; alertBorder = '#FECACA'; alertColor = '#991B1B'; icon = 'fa-triangle-exclamation';
        } else if (clean.toLowerCase().includes('tip') || clean.toLowerCase().includes('pro tip') || /^Tip:/i.test(line)) {
          alertBg = '#ECFDF5'; alertBorder = '#A7F3D0'; alertColor = '#065F46'; icon = 'fa-lightbulb';
        }

        elements.push(
          <div key={`alert-${i}`} style={{ background: alertBg, border: `1px solid ${alertBorder}`, borderRadius: '10px', padding: '0.85rem 1.15rem', margin: '0.85rem 0', color: alertColor, fontSize: '0.88rem', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
            <i className={`fas ${icon}`} style={{ marginTop: '3px', flexShrink: 0, fontSize: '1rem' }}></i>
            <div style={{ flex: 1 }}>{formatInlineText(clean)}</div>
          </div>
        );
        i++;
        continue;
      }

      // 10. Step items: e.g. "Step 1. ..."
      if (/^(?:Step\s+)?\d+[\.:\)]\s+/i.test(line)) {
        const match = line.match(/^(?:Step\s+)?(\d+)[\.:\)]\s*(.*)/i);
        const num = match ? match[1] : '1';
        const content = match ? match[2] : line;
        elements.push(
          <div key={`step-${i}`} style={{ paddingLeft: '0.25rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <span style={{ fontWeight: 800, color: '#2563EB', background: '#EFF6FF', border: '1px solid #BFDBFE', minWidth: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.74rem', flexShrink: 0, marginTop: '2px' }}>
              {num}
            </span>
            <span style={{ flex: 1, color: '#334155' }}>{formatInlineText(content)}</span>
          </div>
        );
        i++;
        continue;
      }

      // 11. Bullet list items
      if (/^[-*•]\s+/.test(line)) {
        elements.push(
          <div key={`bullet-${i}`} style={{ paddingLeft: '0.5rem', marginBottom: '0.4rem', display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ color: '#2563EB', fontSize: '0.85rem' }}>●</span>
            <span style={{ flex: 1, color: '#334155' }}>{formatInlineText(line.replace(/^[-*•]\s+/, ''))}</span>
          </div>
        );
        i++;
        continue;
      }

      // 12. Empty line spacing
      if (!line) {
        elements.push(<div key={`space-${i}`} style={{ height: '0.5rem' }} />);
        i++;
        continue;
      }

      // 13. Paragraph
      elements.push(<p key={`p-${i}`} style={{ margin: '0 0 0.55rem 0', color: '#334155' }}>{formatInlineText(line)}</p>);
      i++;
    }

    return (
      <div style={{ lineHeight: '1.75', color: '#1E293B', fontSize: '0.94rem' }}>
        {elements}
      </div>
    );
  };

  // Post status counts for quick stats & mobile filter pills
  const postCounts = useMemo(() => {
    const published = posts.filter(p => p.is_published !== false).length;
    const drafts = posts.filter(p => p.is_published === false).length;
    return { total: posts.length, published, drafts };
  }, [posts]);

  const hasActiveFilters = Boolean(searchQuery.trim() || selectedCategory !== 'ALL' || statusFilter !== 'ALL');

  // Filter posts
  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      const tagStr = Array.isArray(post.tags) ? post.tags.join(' ') : (post.tags || '');
      const matchesSearch = 
        !searchQuery || 
        post.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.summary?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.author?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tagStr.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCat = selectedCategory === 'ALL' || post.category?.toLowerCase() === selectedCategory.toLowerCase();
      const matchesRole = selectedRole === 'ALL' || post.target_role?.toLowerCase() === selectedRole.toLowerCase();
      const matchesStatus = 
        statusFilter === 'ALL' || 
        (statusFilter === 'PUBLISHED' && post.is_published !== false) ||
        (statusFilter === 'DRAFT' && post.is_published === false);

      return matchesSearch && matchesCat && matchesRole && matchesStatus;
    });
  }, [posts, searchQuery, selectedCategory, selectedRole, statusFilter]);

  return (
    <div className="blog-manager-root" style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '1rem' : '1.75rem', color: '#09090B' }}>
      
      {/* Top Banner Header */}
      <div className="blog-studio-header" style={{
        padding: isMobile ? '1.15rem 1rem' : '2rem 2.25rem',
        borderRadius: isMobile ? '16px' : '20px',
        background: '#09090B',
        border: '1px solid #27272A',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        alignItems: isMobile ? 'stretch' : 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: isMobile ? '0.9rem' : '1.25rem',
        color: '#FFFFFF'
      }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(37, 99, 235, 0.2)', border: '1px solid rgba(37, 99, 235, 0.4)', padding: '0.25rem 0.7rem', borderRadius: '999px', color: '#60A5FA', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
            <i className="fas fa-feather-pointed"></i> Platform Editorial Studio
          </div>
          <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: isMobile ? '1.35rem' : '1.9rem', fontWeight: 900, margin: 0, color: '#FFFFFF', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
            Blog, Directives &amp; Manuals Studio
          </h1>
          <p style={{ margin: '0.35rem 0 0', color: '#A1A1AA', fontSize: isMobile ? '0.82rem' : '0.9rem', maxWidth: '650px', lineHeight: 1.5 }}>
            Compose, format, preview, and publish plain-English educational articles, GES circular guides, and step-by-step user manuals.
          </p>

          {/* Compact Content Stats Strip */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.3rem 0.65rem', fontSize: '0.74rem', fontWeight: 700, color: '#E4E4E7' }}>
              <i className="fas fa-layer-group" style={{ color: '#60A5FA' }}></i> {postCounts.total} Total
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '8px', padding: '0.3rem 0.65rem', fontSize: '0.74rem', fontWeight: 700, color: '#6EE7B7' }}>
              <i className="fas fa-circle-check"></i> {postCounts.published} Published
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.25)', borderRadius: '8px', padding: '0.3rem 0.65rem', fontSize: '0.74rem', fontWeight: 700, color: '#FCD34D' }}>
              <i className="fas fa-pen-ruler"></i> {postCounts.drafts} Drafts
            </span>
          </div>
        </div>

        <button
          onClick={handleOpenNew}
          className="blog-compose-btn"
          style={{
            padding: isMobile ? '0.85rem 1.25rem' : '0.85rem 1.6rem',
            minHeight: '46px',
            width: isMobile ? '100%' : 'auto',
            borderRadius: '12px',
            border: 'none',
            background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: '0 4px 16px rgba(37, 99, 235, 0.4)'
          }}
        >
          <i className="fas fa-plus"></i>
          <span>Compose New Post</span>
        </button>
      </div>

      {/* Toast Alert Notification */}
      {toastMessage && (
        <div style={{
          background: '#ECFDF5',
          border: '1px solid #A7F3D0',
          color: '#065F46',
          padding: '0.85rem 1.1rem',
          borderRadius: '12px',
          fontWeight: 700,
          fontSize: '0.84rem',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 4px 12px rgba(16, 185, 129, 0.15)'
        }}>
          <i className="fas fa-check-circle" style={{ fontSize: '1.1rem', color: '#10B981', flexShrink: 0 }}></i>
          <span style={{ wordBreak: 'break-word' }}>{toastMessage}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="blog-filter-bar" style={{
        background: '#FFFFFF',
        borderRadius: isMobile ? '14px' : '16px',
        border: '1px solid #E4E4E7',
        padding: isMobile ? '0.9rem' : '1.15rem 1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.02)'
      }}>
        {/* Row 1: Search Input + Category Select */}
        <div style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'stretch' : 'center',
          gap: '0.65rem'
        }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            <i className="fas fa-search" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', fontSize: '0.88rem', pointerEvents: 'none' }}></i>
            <input
              type="text"
              placeholder="Search title, summary, tag, or author..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                minHeight: '44px',
                padding: '0.6rem 2.35rem 0.6rem 2.35rem',
                borderRadius: '10px',
                border: '1.5px solid #E2E8F0',
                fontSize: isMobile ? '16px' : '0.88rem',
                background: '#F8FAFC',
                color: '#09090B',
                boxSizing: 'border-box'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  border: 'none',
                  background: '#E2E8F0',
                  color: '#475569',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ✕
              </button>
            )}
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            style={{
              minHeight: '44px',
              padding: '0.55rem 0.85rem',
              borderRadius: '10px',
              border: '1.5px solid #E2E8F0',
              fontSize: isMobile ? '15px' : '0.84rem',
              fontWeight: 600,
              background: '#FFFFFF',
              color: '#0F172A',
              width: isMobile ? '100%' : 'auto',
              minWidth: isMobile ? '0' : '210px'
            }}
          >
            <option value="ALL">All Categories ({posts.length})</option>
            {CATEGORIES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Row 2: Touch-Friendly Status Filter Pills + Active Reset */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div className="blog-status-pills" style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', WebkitOverflowScrolling: 'touch', paddingBottom: '2px' }}>
            {[
              { key: 'ALL', label: 'All', count: postCounts.total },
              { key: 'PUBLISHED', label: 'Published', count: postCounts.published },
              { key: 'DRAFT', label: 'Drafts', count: postCounts.drafts }
            ].map(tab => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  style={{
                    flexShrink: 0,
                    minHeight: '36px',
                    padding: '0.35rem 0.85rem',
                    borderRadius: '999px',
                    border: active ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                    background: active ? '#EFF6FF' : '#F8FAFC',
                    color: active ? '#1D4ED8' : '#475569',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>{tab.label}</span>
                  <span style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    padding: '0.08rem 0.42rem',
                    borderRadius: '999px',
                    background: active ? '#2563EB' : '#E2E8F0',
                    color: active ? '#FFFFFF' : '#475569'
                  }}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('ALL');
                setStatusFilter('ALL');
              }}
              style={{
                minHeight: '34px',
                padding: '0.3rem 0.7rem',
                borderRadius: '8px',
                border: '1px solid #FECACA',
                background: '#FEF2F2',
                color: '#DC2626',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <i className="fas fa-rotate-left"></i> Reset
            </button>
          )}
        </div>
      </div>

      {/* Posts List / Grid */}
      {loading ? (
        <div style={{ padding: '4rem 1rem', display: 'flex', justifyContent: 'center' }}>
          <LogoPreloader text="Loading Blog &amp; Manuals..." />
        </div>
      ) : filteredPosts.length === 0 ? (
        <div style={{ padding: isMobile ? '2.5rem 1.25rem' : '4rem 2rem', textAlign: 'center', background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E4E4E7' }}>
          <i className="fas fa-file-lines" style={{ fontSize: '2.75rem', color: '#D4D4D8', marginBottom: '0.85rem', display: 'block' }}></i>
          <h3 style={{ margin: '0 0 0.45rem 0', fontWeight: 800, color: '#09090B', fontSize: isMobile ? '1.05rem' : '1.15rem' }}>No Blog Posts or Manuals Found</h3>
          <p style={{ color: '#71717A', fontSize: '0.86rem', margin: '0 0 1.25rem 0' }}>
            {hasActiveFilters ? 'Try clearing your search or category filter.' : 'Start by composing a new article or converting a directive from the GES Radar.'}
          </p>
          <button
            onClick={handleOpenNew}
            style={{ minHeight: '44px', padding: '0.65rem 1.4rem', borderRadius: '10px', background: '#2563EB', color: '#FFFFFF', border: 'none', fontWeight: 800, cursor: 'pointer' }}
          >
            + Compose First Post
          </button>
        </div>
      ) : (
        <div className="blog-posts-grid" style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))', gap: isMobile ? '0.9rem' : '1.25rem' }}>
          {filteredPosts.map(post => (
            <div
              key={post.id}
              className="blog-post-card"
              style={{
                background: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid #E4E4E7',
                padding: isMobile ? '1.1rem' : '1.4rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.9rem',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.02)',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease'
              }}
            >
              <div>
                {post.cover_image && (
                  <div
                    onClick={() => handleOpenEdit(post)}
                    style={{
                      marginBottom: '0.8rem',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      border: '1px solid #F1F5F9',
                      background: '#F8FAFC',
                      cursor: 'pointer'
                    }}
                  >
                    <img
                      src={normalizeImageUrl(post.cover_image)}
                      alt={post.title || 'Article cover'}
                      loading="lazy"
                      style={{
                        width: '100%',
                        height: isMobile ? '155px' : '150px',
                        objectFit: 'cover',
                        display: 'block'
                      }}
                      onError={(e) => {
                        e.currentTarget.parentElement.style.display = 'none';
                      }}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.22rem 0.55rem', borderRadius: '6px', background: '#EFF6FF', color: '#2563EB', border: '1px solid #DBEAFE', maxWidth: '72%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {post.category || 'General'}
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: post.is_published !== false ? '#059669' : '#D97706', display: 'inline-flex', alignItems: 'center', gap: '5px', background: post.is_published !== false ? '#ECFDF5' : '#FFFBEB', padding: '0.18rem 0.55rem', borderRadius: '999px', border: post.is_published !== false ? '1px solid #A7F3D0' : '1px solid #FDE68A' }}>
                    <i className={`fas fa-circle ${post.is_published !== false ? 'text-emerald-500' : 'text-amber-500'}`} style={{ fontSize: '0.45rem' }}></i>
                    {post.is_published !== false ? 'Published' : 'Draft'}
                  </span>
                </div>

                <h3
                  onClick={() => handleOpenEdit(post)}
                  style={{ margin: '0 0 0.45rem 0', fontSize: isMobile ? '1.02rem' : '1.06rem', fontWeight: 800, color: '#09090B', lineHeight: 1.35, fontFamily: 'Outfit, sans-serif', cursor: 'pointer' }}
                >
                  {post.title}
                </h3>

                <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748B', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {post.summary}
                </p>

                {/* Tag Pills */}
                {post.tags && (Array.isArray(post.tags) ? post.tags : post.tags.split(',')).filter(Boolean).length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '0.7rem' }}>
                    {(Array.isArray(post.tags) ? post.tags : post.tags.split(',')).filter(Boolean).slice(0, 4).map((t, idx) => (
                      <span
                        key={idx}
                        onClick={(e) => { e.stopPropagation(); setSearchQuery(t.trim()); }}
                        title={`Filter by #${t.trim()}`}
                        style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2563EB', background: '#EFF6FF', padding: '0.2rem 0.5rem', borderRadius: '6px', cursor: 'pointer', border: '1px solid #DBEAFE' }}
                      >
                        #{t.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <i className="fas fa-user" style={{ color: '#94A3B8' }}></i>
                    <span style={{ maxWidth: '170px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.author || 'Admin'}</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <i className="fas fa-clock" style={{ color: '#94A3B8' }}></i>
                    {post.read_time || '3 min'}
                  </span>
                </div>

                {/* Touch-Friendly Card Action Bar */}
                <div className="blog-card-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(post)}
                    title="Edit Post in Studio"
                    style={{
                      flex: 1,
                      minHeight: '40px',
                      background: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      borderRadius: '10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      color: '#1D4ED8',
                      fontWeight: 800,
                      fontSize: '0.82rem',
                      cursor: 'pointer'
                    }}
                  >
                    <i className="fas fa-pen-to-square" style={{ fontSize: '0.82rem' }}></i>
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyLink(post)}
                    title="Copy Public Link to Article"
                    aria-label="Copy Public Link"
                    style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', cursor: 'pointer', flexShrink: 0 }}
                  >
                    <i className="fas fa-link" style={{ fontSize: '0.85rem' }}></i>
                  </button>

                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${post.title}\n\n${window.location.origin}/blog/${post.slug || post.id}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Share Official Headline on WhatsApp"
                    aria-label="Share on WhatsApp"
                    style={{ background: '#DCFCE7', border: '1px solid #BBF7D0', width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#15803D', textDecoration: 'none', flexShrink: 0 }}
                  >
                    <i className="fab fa-whatsapp" style={{ fontSize: '1rem' }}></i>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleDeletePost(post.id)}
                    title="Delete Post"
                    aria-label="Delete Post"
                    style={{ background: '#FEF2F2', border: '1px solid #FECACA', width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626', cursor: 'pointer', flexShrink: 0 }}
                  >
                    <i className="fas fa-trash-can" style={{ fontSize: '0.85rem' }}></i>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FULL-FEATURED BLOGGER COMPOSER & EDIT STUDIO MODAL */}
      {isEditorOpen && (
        <div
          className="blog-studio-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100000,
            padding: isMobile ? 0 : '1.25rem'
          }}
        >
          <div
            className="blog-studio-modal"
            style={{
              background: '#FFFFFF',
              borderRadius: isMobile ? 0 : '20px',
              width: '100%',
              maxWidth: isMobile ? '100%' : '1200px',
              height: isMobile ? '100dvh' : '92vh',
              maxHeight: isMobile ? '100dvh' : '92vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.4)'
            }}
          >
            
            {/* Studio Top Header */}
            <div style={{
              padding: isMobile ? '0.75rem 0.95rem' : '1.15rem 1.75rem',
              background: '#09090B',
              color: '#FFFFFF',
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              justifyContent: 'space-between',
              gap: isMobile ? '0.65rem' : '1rem',
              borderBottom: '1px solid #27272A',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <div style={{ width: isMobile ? '32px' : '36px', height: isMobile ? '32px' : '36px', borderRadius: '10px', background: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', fontSize: isMobile ? '0.9rem' : '1rem', flexShrink: 0 }}>
                    <i className="fas fa-feather-pointed"></i>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ margin: 0, fontSize: isMobile ? '0.98rem' : '1.15rem', fontWeight: 900, fontFamily: 'Outfit, sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {editingPost ? (isMobile ? 'Edit Article' : 'Edit Blog Article / Manual') : (isMobile ? 'New Article' : 'Compose New Article & Manual')}
                    </h2>
                    <span style={{ fontSize: '0.72rem', color: '#A1A1AA' }}>
                      {stats.words} words • {stats.readTime}
                    </span>
                  </div>
                </div>

                {isMobile && (
                  <button
                    type="button"
                    aria-label="Close editor"
                    onClick={() => setIsEditorOpen(false)}
                    style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '10px', color: '#E4E4E7', width: '38px', height: '38px', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* View Mode Toggle & Close */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ display: 'flex', flex: isMobile ? 1 : 'initial', background: '#18181B', borderRadius: '10px', padding: '3px', border: '1px solid #27272A' }}>
                  <button
                    type="button"
                    onClick={() => setEditorMode('write')}
                    style={{ flex: isMobile ? 1 : 'initial', minHeight: isMobile ? '36px' : 'auto', padding: '0.35rem 0.75rem', borderRadius: '7px', border: 'none', background: editorMode === 'write' ? '#2563EB' : 'transparent', color: '#FFFFFF', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                  >
                    <i className="fas fa-pen"></i> Write
                  </button>
                  {!isMobile && (
                    <button
                      type="button"
                      onClick={() => setEditorMode('split')}
                      style={{ padding: '0.35rem 0.75rem', borderRadius: '7px', border: 'none', background: editorMode === 'split' ? '#2563EB' : 'transparent', color: '#FFFFFF', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                    >
                      <i className="fas fa-columns"></i> Split View
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditorMode('preview')}
                    style={{ flex: isMobile ? 1 : 'initial', minHeight: isMobile ? '36px' : 'auto', padding: '0.35rem 0.75rem', borderRadius: '7px', border: 'none', background: editorMode === 'preview' ? '#2563EB' : 'transparent', color: '#FFFFFF', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                  >
                    <i className="fas fa-eye"></i> Live Preview
                  </button>
                </div>

                {!isMobile && (
                  <button
                    type="button"
                    aria-label="Close editor"
                    onClick={() => setIsEditorOpen(false)}
                    style={{ background: 'transparent', border: 'none', color: '#A1A1AA', fontSize: '1.4rem', cursor: 'pointer', marginLeft: '6px' }}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Studio Body Scrollable */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
              
              {/* Left Column: Metadata & Write Area */}
              <div style={{
                flex: editorMode === 'preview' ? 0 : 1,
                display: editorMode === 'preview' ? 'none' : 'flex',
                flexDirection: 'column',
                borderRight: !isMobile && editorMode === 'split' ? '1px solid #E2E8F0' : 'none',
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch',
                padding: isMobile ? '0.95rem' : '1.5rem',
                gap: isMobile ? '0.95rem' : '1.25rem',
                minWidth: 0
              }}>
                
                {/* 1-Click Templates Bar */}
                <div style={{ background: '#F8FAFC', padding: isMobile ? '0.7rem 0.85rem' : '0.85rem 1rem', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', marginBottom: '6px' }}>
                    ⚡ 1-Click Starter Templates:
                  </div>
                  <div className="blog-templates-strip" style={{ display: 'flex', flexWrap: isMobile ? 'nowrap' : 'wrap', overflowX: isMobile ? 'auto' : 'visible', WebkitOverflowScrolling: 'touch', gap: '6px', paddingBottom: isMobile ? '2px' : 0 }}>
                    {PRESET_TEMPLATES.map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => applyTemplate(t)}
                        style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.4rem 0.75rem' : '0.35rem 0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', color: '#1E293B', whiteSpace: 'nowrap' }}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label style={{ display: 'block', fontWeight: 800, fontSize: '0.82rem', color: '#09090B', marginBottom: '0.35rem' }}>
                    Article Title *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. GES Directive: 30% Continuous Assessment & 70% Terminal Exam Policy"
                    value={formData.title}
                    onChange={handleTitleChange}
                    style={{ width: '100%', minHeight: '44px', padding: '0.7rem 0.85rem', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: isMobile ? '16px' : '1rem', fontWeight: 800, boxSizing: 'border-box' }}
                  />
                </div>

                {/* Summary / Excerpt */}
                <div>
                  <label style={{ display: 'block', fontWeight: 800, fontSize: '0.78rem', color: '#09090B', marginBottom: '0.3rem' }}>
                    Executive Summary / Excerpt
                  </label>
                  <textarea
                    rows={2}
                    value={formData.summary}
                    onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                    placeholder="Short plain-English summary of what this directive or manual accomplishes..."
                    style={{ width: '100%', padding: '0.65rem 0.8rem', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: isMobile ? '16px' : '0.84rem', lineHeight: 1.45, fontFamily: 'inherit', boxSizing: 'border-box' }}
                  />
                </div>

                {/* Mobile Collapsible Settings Toggle */}
                {isMobile && (
                  <button
                    type="button"
                    onClick={() => setMobileSettingsOpen(prev => !prev)}
                    style={{
                      width: '100%',
                      minHeight: '46px',
                      padding: '0.65rem 0.9rem',
                      borderRadius: '12px',
                      border: '1.5px solid #E2E8F0',
                      background: mobileSettingsOpen ? '#EFF6FF' : '#F8FAFC',
                      color: '#0F172A',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <i className="fas fa-sliders" style={{ color: '#2563EB' }}></i>
                        <span>Post Settings, Tags &amp; Cover</span>
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {formData.category} • {formData.target_role} • {(formData.tags || []).length} tags
                      </div>
                    </div>
                    <i className={`fas fa-chevron-${mobileSettingsOpen ? 'up' : 'down'}`} style={{ color: '#64748B', flexShrink: 0 }}></i>
                  </button>
                )}

                {/* Metadata, Tags & Cover Section (Always open on desktop; collapsible on mobile) */}
                {(!isMobile || mobileSettingsOpen) && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '0.9rem' : '1.15rem', ...(isMobile ? { background: '#F8FAFC', padding: '0.9rem', borderRadius: '12px', border: '1px solid #E2E8F0' } : {}) }}>
                    {/* Metadata Row: Category, Role, Badge */}
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.8rem' }}>
                      <div>
                        <label style={{ display: 'block', fontWeight: 800, fontSize: '0.76rem', color: '#475569', marginBottom: '0.3rem' }}>
                          Category
                        </label>
                        <select
                          value={formData.category}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                          style={{ width: '100%', minHeight: '42px', padding: '0.55rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: isMobile ? '15px' : '0.82rem', fontWeight: 600, background: '#FFFFFF' }}
                        >
                          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontWeight: 800, fontSize: '0.76rem', color: '#475569', marginBottom: '0.3rem' }}>
                          Target Role
                        </label>
                        <select
                          value={formData.target_role}
                          onChange={(e) => setFormData({ ...formData, target_role: e.target.value })}
                          style={{ width: '100%', minHeight: '42px', padding: '0.55rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: isMobile ? '15px' : '0.82rem', fontWeight: 600, background: '#FFFFFF' }}
                        >
                          {TARGET_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontWeight: 800, fontSize: '0.76rem', color: '#475569', marginBottom: '0.3rem' }}>
                          Pill Badge Tag
                        </label>
                        <select
                          value={formData.featured_badge}
                          onChange={(e) => setFormData({ ...formData, featured_badge: e.target.value })}
                          style={{ width: '100%', minHeight: '42px', padding: '0.55rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: isMobile ? '15px' : '0.82rem', fontWeight: 600, background: '#FFFFFF' }}
                        >
                          {BADGES.map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                      </div>
                    </div>

                    {/* Interactive Tags & Topic Classification */}
                    <div style={{ background: isMobile ? '#FFFFFF' : '#F8FAFC', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                      <label style={{ display: 'block', fontWeight: 800, fontSize: '0.78rem', color: '#09090B', marginBottom: '0.35rem' }}>
                        Tags &amp; Topic Classifications
                      </label>
                      
                      {/* Current Tags Pill List */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '0.5rem' }}>
                        {(formData.tags || []).map((tag, idx) => (
                          <span
                            key={idx}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: '#EFF6FF',
                              color: '#2563EB',
                              border: '1px solid #BFDBFE',
                              padding: '0.25rem 0.65rem',
                              borderRadius: '999px',
                              fontSize: '0.76rem',
                              fontWeight: 800
                            }}
                          >
                            #{tag}
                            <button
                              type="button"
                              onClick={() => handleRemoveTag(idx)}
                              style={{ background: 'transparent', border: 'none', color: '#2563EB', cursor: 'pointer', padding: '2px', fontSize: '0.78rem', fontWeight: 900 }}
                            >
                              ✕
                            </button>
                          </span>
                        ))}
                      </div>

                      {/* Input Box for New Tag */}
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          placeholder="Type a tag and press Enter..."
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={handleTagKeyDown}
                          style={{ flex: 1, minHeight: '40px', minWidth: 0, padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: isMobile ? '16px' : '0.8rem' }}
                        />
                        <button
                          type="button"
                          onClick={() => handleAddTag(tagInput)}
                          style={{ minHeight: '40px', padding: '0.45rem 0.9rem', borderRadius: '8px', background: '#2563EB', color: '#FFFFFF', border: 'none', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer', flexShrink: 0 }}
                        >
                          + Add
                        </button>
                      </div>

                      {/* Suggested Popular Tags */}
                      <div style={{ marginTop: '0.55rem', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 700 }}>Popular:</span>
                        {['BECE', 'ContinuousAssessment', 'Curriculum', 'Timetable', 'GES', 'SchoolManagement', 'TeacherCPD', 'ReportCards'].map(pop => (
                          <button
                            key={pop}
                            type="button"
                            onClick={() => handleAddTag(pop)}
                            style={{ background: '#FFFFFF', border: '1px dashed #CBD5E1', padding: '0.25rem 0.5rem', borderRadius: '6px', fontSize: '0.72rem', color: '#475569', cursor: 'pointer' }}
                          >
                            + #{pop}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Cover Image & URL Slug */}
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', background: isMobile ? '#FFFFFF' : '#F8FAFC', padding: '0.9rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem', gap: '8px', flexWrap: 'wrap' }}>
                          <label style={{ fontWeight: 800, fontSize: '0.76rem', color: '#09090B' }}>
                            Cover Photo (WebP Cloud URL)
                          </label>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <label style={{ fontSize: '0.74rem', color: '#FFFFFF', fontWeight: 800, cursor: uploadingCover ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.3rem 0.65rem', background: uploadingCover ? '#64748B' : '#0284C7', borderRadius: '7px' }}>
                              <i className={`fas ${uploadingCover ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'}`}></i>
                              <span>{uploadingCover ? 'Uploading...' : 'Upload Photo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploadingCover}
                                onChange={handleCoverImageUpload}
                                style={{ display: 'none' }}
                              />
                            </label>
                            {formData.cover_image && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData(prev => ({ ...prev, cover_image: '' }));
                                  setCoverUploadMeta(null);
                                  setCoverUploadError('');
                                }}
                                style={{ fontSize: '0.72rem', color: '#DC2626', fontWeight: 800, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '7px', padding: '0.3rem 0.55rem', cursor: 'pointer' }}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>

                        <input
                          type="text"
                          placeholder="Upload from device above or paste image URL..."
                          value={formData.cover_image}
                          onChange={(e) => {
                            setCoverUploadError('');
                            setFormData({ ...formData, cover_image: e.target.value });
                          }}
                          style={{ width: '100%', minHeight: '42px', padding: '0.55rem 0.7rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: isMobile ? '16px' : '0.82rem', boxSizing: 'border-box' }}
                        />

                        {coverUploadMeta && (
                          <div style={{ marginTop: '0.4rem', fontSize: '0.72rem', fontWeight: 700, color: '#059669', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <i className="fas fa-circle-check"></i>
                            <span>Optimized {coverUploadMeta.originalSizeKB} KB → {coverUploadMeta.sizeKB} KB {coverUploadMeta.extension.toUpperCase()} • Hosted</span>
                          </div>
                        )}

                        {coverUploadError && (
                          <div style={{ marginTop: '0.4rem', fontSize: '0.74rem', fontWeight: 700, color: '#DC2626', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '6px', padding: '0.4rem 0.6rem' }}>
                            <i className="fas fa-triangle-exclamation" style={{ marginRight: '5px' }}></i>
                            {coverUploadError}
                          </div>
                        )}

                        {formData.cover_image && !/^data:image\//i.test(formData.cover_image) && (
                          <div style={{ marginTop: '0.55rem', borderRadius: '10px', overflow: 'hidden', border: '1px solid #E2E8F0', background: '#F8FAFC' }}>
                            <img
                              src={normalizeImageUrl(formData.cover_image)}
                              alt="Cover preview"
                              style={{ width: '100%', maxHeight: '130px', objectFit: 'cover', display: 'block' }}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          </div>
                        )}
                      </div>

                      <div>
                        <label style={{ display: 'block', fontWeight: 800, fontSize: '0.76rem', color: '#09090B', marginBottom: '0.4rem' }}>
                          Public URL Slug
                        </label>
                        <input
                          type="text"
                          value={formData.slug}
                          onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                          style={{ width: '100%', minHeight: '42px', padding: '0.55rem 0.7rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: isMobile ? '15px' : '0.82rem', fontFamily: 'monospace', boxSizing: 'border-box' }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Rich Markdown Formatting Toolbar */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem', gap: '8px', flexWrap: 'wrap' }}>
                    <label style={{ fontWeight: 800, fontSize: '0.8rem', color: '#09090B' }}>
                      Article Body (Markdown)
                    </label>
                    <span style={{ fontSize: '0.7rem', color: '#64748B' }}>
                      {isMobile ? 'Swipe toolbar →' : 'Supports H1-H3, lists, tables, alerts, and official links'}
                    </span>
                  </div>

                  {/* The Toolbar — Sticky & Horizontally Swipeable on Mobile */}
                  <div
                    className="blog-md-toolbar"
                    style={{
                      display: 'flex',
                      flexWrap: isMobile ? 'nowrap' : 'wrap',
                      overflowX: isMobile ? 'auto' : 'visible',
                      WebkitOverflowScrolling: 'touch',
                      position: isMobile ? 'sticky' : 'static',
                      top: isMobile ? '-0.95rem' : 'auto',
                      zIndex: 10,
                      gap: isMobile ? '6px' : '4px',
                      padding: isMobile ? '0.5rem 0.55rem' : '0.5rem',
                      background: '#F1F5F9',
                      borderRadius: '10px 10px 0 0',
                      border: '1.5px solid #CBD5E1',
                      borderBottom: 'none',
                      alignItems: 'center'
                    }}
                  >
                    <button type="button" title="Heading 1" onClick={() => insertMarkdown('# ', '', 'Main Heading')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer' }}>H1</button>
                    <button type="button" title="Heading 2" onClick={() => insertMarkdown('## ', '', 'Section Heading')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer' }}>H2</button>
                    <button type="button" title="Heading 3" onClick={() => insertMarkdown('### ', '', 'Subsection')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer' }}>H3</button>
                    
                    <div style={{ width: '1px', height: '20px', background: '#CBD5E1', margin: '0 2px', flexShrink: 0 }} />

                    <button type="button" title="Bold Text" onClick={() => insertMarkdown('**', '**', 'bold text')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer' }}><strong>B</strong></button>
                    <button type="button" title="Italic Text" onClick={() => insertMarkdown('*', '*', 'italic text')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontStyle: 'italic', fontSize: '0.76rem', cursor: 'pointer' }}><em>I</em></button>
                    <button type="button" title="Inline Code" onClick={() => insertMarkdown('`', '`', 'code')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontFamily: 'monospace', fontSize: '0.76rem', cursor: 'pointer' }}>&lt;/&gt;</button>

                    <div style={{ width: '1px', height: '20px', background: '#CBD5E1', margin: '0 2px', flexShrink: 0 }} />

                    <button type="button" title="Numbered Step" onClick={() => insertMarkdown('Step 1. ', '', 'Action instruction')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>1. Step</button>
                    <button type="button" title="Bullet Point" onClick={() => insertMarkdown('- ', '', 'Bullet item')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>• List</button>

                    <div style={{ width: '1px', height: '20px', background: '#CBD5E1', margin: '0 2px', flexShrink: 0 }} />

                    {/* Image Insertion Button */}
                    <button
                      type="button"
                      title="Upload or Insert Image with Full Alignment & Size Controls"
                      onClick={() => {
                        setImgUploadError('');
                        setImgUploadMeta(null);
                        setImageModalOpen(true);
                      }}
                      style={{
                        flexShrink: 0,
                        minHeight: isMobile ? '36px' : 'auto',
                        padding: '0.35rem 0.75rem',
                        borderRadius: '6px',
                        border: '1.5px solid #0284C7',
                        background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                        color: '#FFFFFF',
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 2px 8px rgba(2, 132, 199, 0.25)'
                      }}
                    >
                      <i className="fas fa-image"></i>
                      <span>{isMobile ? 'Image' : '+ Insert / Upload Image'}</span>
                    </button>

                    <button type="button" title="Info Alert Box" onClick={() => insertMarkdown('> **Important:** ', '', 'Alert message text here')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #BFDBFE', background: '#EFF6FF', color: '#1E40AF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>Info Box</button>
                    <button type="button" title="Warning Box" onClick={() => insertMarkdown('> **Warning:** ', '', 'Compliance warning text here')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #FECACA', background: '#FEF2F2', color: '#991B1B', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>Warning</button>
                    <button type="button" title="Tip Box" onClick={() => insertMarkdown('> **Pro Tip:** ', '', 'Helpful tip text here')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #A7F3D0', background: '#ECFDF5', color: '#065F46', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>Tip Box</button>

                    <div style={{ width: '1px', height: '20px', background: '#CBD5E1', margin: '0 2px', flexShrink: 0 }} />

                    <button type="button" title="Table Generator" onClick={() => insertMarkdown('\n| Item | Description | Weight |\n| :--- | :--- | :---: |\n| Class Exercise | Formative Assessment | 10% |\n| Mid-Term Exam | Continuous Check | 20% |\n| Terminal Exam | Final Exam Score | 70% |\n', '', '')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>Table</button>
                    <button type="button" title="Insert Link" onClick={() => insertMarkdown('[', '](https://ges.gov.gh)', 'Read Official Notice')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>Link</button>
                    <button type="button" title="Insert Float Left Image" onClick={() => insertMarkdown('\n![Figure Caption | left | 320px](', ')\n', 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>📷 Left</button>
                    <button type="button" title="Insert Float Right Image" onClick={() => insertMarkdown('\n![Figure Caption | right | 320px](', ')\n', 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>📷 Right</button>
                    <button type="button" title="Official Source Box" onClick={() => insertMarkdown('\n---\n\n## 🏛️ Official Verification & Reference Document\n👉 **[View Original Directive on Ghana Education Service (Direct Page)](https://ges.gov.gh)**\n', '', '')} style={{ flexShrink: 0, minHeight: isMobile ? '36px' : 'auto', padding: isMobile ? '0.35rem 0.65rem' : '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>🏛️ Official Box</button>
                  </div>

                  <textarea
                    ref={textareaRef}
                    rows={isMobile ? 14 : 12}
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Type or paste your article markdown here..."
                    style={{
                      width: '100%',
                      padding: '0.85rem',
                      borderRadius: '0 0 10px 10px',
                      border: '1.5px solid #CBD5E1',
                      fontSize: isMobile ? '16px' : '0.88rem',
                      lineHeight: 1.6,
                      fontFamily: isMobile ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'monospace',
                      minHeight: isMobile ? '260px' : '220px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                {/* Broadcast Checkbox & Status Toggle */}
                <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', borderTop: '1px solid #E2E8F0', paddingTop: '1rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.84rem', fontWeight: 700, color: '#09090B', cursor: 'pointer', padding: isMobile ? '0.65rem 0.8rem' : 0, background: isMobile ? '#F8FAFC' : 'transparent', borderRadius: isMobile ? '10px' : 0, border: isMobile ? '1px solid #E2E8F0' : 'none' }}>
                    <input
                      type="checkbox"
                      checked={formData.dispatch_broadcast}
                      onChange={(e) => setFormData({ ...formData, dispatch_broadcast: e.target.checked })}
                      style={{ width: '18px', height: '18px', flexShrink: 0 }}
                    />
                    <span>Dispatch top notification banner across school dashboards</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.84rem', fontWeight: 700, color: '#09090B', cursor: 'pointer', padding: isMobile ? '0.65rem 0.8rem' : 0, background: isMobile ? '#EFF6FF' : 'transparent', borderRadius: isMobile ? '10px' : 0, border: isMobile ? '1px solid #BFDBFE' : 'none' }}>
                    <input
                      type="checkbox"
                      checked={formData.is_published}
                      onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                      style={{ width: '18px', height: '18px', flexShrink: 0 }}
                    />
                    <span>Publish Immediately (Make Live)</span>
                  </label>
                </div>

              </div>

              {/* Right Column: Live Reader Preview Pane */}
              <div style={{
                flex: editorMode === 'write' ? 0 : 1,
                display: editorMode === 'write' ? 'none' : 'flex',
                flexDirection: 'column',
                background: '#FAFAFA',
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch',
                padding: isMobile ? '0.85rem' : '2rem 2.25rem',
                minWidth: 0
              }}>
                <div style={{
                  background: '#FFFFFF',
                  borderRadius: isMobile ? '14px' : '16px',
                  border: '1px solid #E2E8F0',
                  padding: isMobile ? '1.15rem 1rem' : '2.25rem',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
                  maxWidth: '750px',
                  margin: '0 auto',
                  width: '100%',
                  boxSizing: 'border-box'
                }}>
                  {/* Preview Article Header */}
                  <div style={{ borderBottom: '1px solid #E2E8F0', paddingBottom: '1.1rem', marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: '6px', background: '#EFF6FF', color: '#2563EB', border: '1px solid #DBEAFE' }}>
                        📁 {formData.category}
                      </span>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: '6px', background: '#F5F3FF', color: '#7C3AED', border: '1px solid #EDE9FE' }}>
                        🏷️ {formData.featured_badge}
                      </span>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B' }}>
                        🎯 For: {formData.target_role}
                      </span>
                    </div>

                    <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: isMobile ? '1.35rem' : '1.8rem', fontWeight: 900, color: '#09090B', margin: '0 0 0.7rem 0', lineHeight: 1.3 }}>
                      {formData.title || 'Untitled Article'}
                    </h1>

                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px 14px', fontSize: '0.76rem', color: '#64748B' }}>
                      <span><i className="fas fa-user-circle" style={{ marginRight: '4px', color: '#2563EB' }}></i>{formData.author}</span>
                      <span><i className="fas fa-clock" style={{ marginRight: '4px', color: '#2563EB' }}></i>{stats.readTime}</span>
                      <span><i className="fas fa-calendar" style={{ marginRight: '4px', color: '#2563EB' }}></i>{new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </div>

                    {formData.summary && (
                      <div style={{ marginTop: '0.9rem', padding: '0.8rem 0.95rem', background: '#F8FAFC', borderRadius: '10px', borderLeft: '4px solid #2563EB', fontSize: '0.86rem', color: '#334155', fontStyle: 'italic', lineHeight: 1.55 }}>
                        {formData.summary}
                      </div>
                    )}

                    {formData.cover_image && (
                      <div style={{ marginTop: '1rem', borderRadius: '12px', overflow: 'hidden', border: '1px solid #E2E8F0', background: '#F8FAFC' }}>
                        <img
                          src={normalizeImageUrl(formData.cover_image)}
                          alt={formData.title || 'Article cover'}
                          style={{ width: '100%', maxHeight: isMobile ? '220px' : '320px', objectFit: 'cover', display: 'block' }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Preview Article Markdown Content */}
                  <div style={{ wordBreak: 'break-word' }}>
                    {renderMarkdown(formData.content)}
                  </div>

                  {/* Preview Tags */}
                  {formData.tags && formData.tags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #F1F5F9' }}>
                      {formData.tags.map((t, idx) => (
                        <span key={idx} style={{ fontSize: '0.74rem', fontWeight: 800, color: '#2563EB', background: '#EFF6FF', padding: '0.2rem 0.6rem', borderRadius: '999px', border: '1px solid #BFDBFE' }}>
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Preview WhatsApp Share Bar */}
                  <div style={{ marginTop: '1.75rem', paddingTop: '1.1rem', borderTop: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>
                      <i className="fas fa-share-nodes" style={{ marginRight: '5px', color: '#2563EB' }}></i>
                      Headline WhatsApp Share Preview:
                    </div>
                    <div style={{ background: '#25D366', color: '#FFFFFF', padding: '0.35rem 0.75rem', borderRadius: '8px', fontSize: '0.76rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <i className="fab fa-whatsapp"></i>
                      <span>Share on WhatsApp</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Studio Bottom Bar */}
            <div style={{
              padding: isMobile ? '0.75rem 0.95rem calc(0.75rem + env(safe-area-inset-bottom, 0px))' : '1rem 1.75rem',
              background: '#FFFFFF',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              flexShrink: 0
            }}>
              {!isMobile && (
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                  Article destination: <code>/blog/{formData.slug || 'slug'}</code>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: isMobile ? '100%' : 'auto' }}>
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  style={{ flex: isMobile ? 1 : 'initial', minHeight: '44px', padding: '0.65rem 1.15rem', borderRadius: '10px', background: '#F4F4F5', border: '1px solid #E4E4E7', color: '#27272A', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePost}
                  disabled={saving}
                  style={{
                    flex: isMobile ? 2 : 'initial',
                    minHeight: '44px',
                    padding: isMobile ? '0.65rem 1.1rem' : '0.65rem 1.75rem',
                    borderRadius: '10px',
                    background: '#2563EB',
                    border: 'none',
                    color: '#FFFFFF',
                    fontWeight: 900,
                    fontSize: isMobile ? '0.88rem' : '0.9rem',
                    cursor: saving ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)'
                  }}
                >
                  <i className="fas fa-check"></i>
                  <span>{saving ? 'Publishing...' : editingPost ? 'Update Post' : (isMobile ? 'Publish Post' : 'Publish to Blog & Manuals')}</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 📷 IMAGE INSERTER & UPLOADER MODAL */}
      {imageModalOpen && (
        <div
          className="blog-img-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(9, 9, 11, 0.75)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: isMobile ? 'flex-end' : 'center',
            justifyContent: 'center',
            zIndex: 100010,
            padding: isMobile ? 0 : '1rem'
          }}
          onClick={() => setImageModalOpen(false)}
        >
          <div
            className="blog-img-modal"
            style={{
              background: '#FFFFFF',
              borderRadius: isMobile ? '20px 20px 0 0' : '20px',
              width: '100%',
              maxWidth: isMobile ? '100%' : '560px',
              maxHeight: '90dvh',
              overflowY: 'auto',
              WebkitOverflowScrolling: 'touch',
              padding: isMobile ? '1.2rem 1rem calc(1.2rem + env(safe-area-inset-bottom, 0px))' : '1.75rem',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: isMobile ? '1rem' : '1.25rem',
              boxSizing: 'border-box'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', flexShrink: 0 }}>
                  <i className="fas fa-image"></i>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: isMobile ? '1.05rem' : '1.15rem', fontWeight: 800, color: '#09090B' }}>
                    Insert Article Image
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#64748B' }}>
                    Upload a photo or paste a link and set alignment
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close image modal"
                onClick={() => setImageModalOpen(false)}
                style={{ background: '#F4F4F5', border: 'none', borderRadius: '8px', width: '36px', height: '36px', fontSize: '1.05rem', cursor: 'pointer', color: '#52525B', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
              >
                ✕
              </button>
            </div>

            {/* Option A: Upload from Device */}
            <div style={{ background: '#F8FAFC', border: '1.5px dashed #CBD5E1', borderRadius: '14px', padding: '1rem', textAlign: 'center' }}>
              <i className={`fas ${uploadingImg ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'}`} style={{ fontSize: '1.65rem', color: '#0284C7', marginBottom: '0.35rem' }}></i>
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0F172A', marginBottom: '0.2rem' }}>
                Upload from Device (Auto-Optimized WebP)
              </div>
              <p style={{ fontSize: '0.74rem', color: '#64748B', margin: '0 0 0.7rem 0' }}>
                Compressed to lightweight WebP &amp; hosted in cloud storage (no heavy base64)
              </p>
              <label style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                minHeight: '42px',
                padding: '0.5rem 1.15rem',
                borderRadius: '10px',
                background: uploadingImg ? '#64748B' : '#0284C7',
                color: '#FFFFFF',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: uploadingImg ? 'wait' : 'pointer'
              }}>
                <i className={`fas ${uploadingImg ? 'fa-spinner fa-spin' : 'fa-folder-open'}`}></i>
                <span>{uploadingImg ? 'Optimizing & Uploading...' : 'Choose Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingImg}
                  onChange={handleImageFileUpload}
                  style={{ display: 'none' }}
                />
              </label>

              {imgUploadMeta && (
                <div style={{ marginTop: '0.65rem', display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0', borderRadius: '999px', padding: '0.25rem 0.75rem', fontSize: '0.73rem', fontWeight: 800 }}>
                  <i className="fas fa-circle-check"></i>
                  <span>{imgUploadMeta.originalSizeKB} KB → {imgUploadMeta.sizeKB} KB {imgUploadMeta.extension.toUpperCase()} • Hosted URL Ready</span>
                </div>
              )}

              {imgUploadError && (
                <div style={{ marginTop: '0.65rem', background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.76rem', fontWeight: 700, textAlign: 'left' }}>
                  <i className="fas fa-triangle-exclamation" style={{ marginRight: '6px' }}></i>
                  {imgUploadError}
                </div>
              )}
            </div>

            {/* Option B: Or Image URL */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#09090B', marginBottom: '0.35rem' }}>
                Hosted Image URL
              </label>
              <input
                type="text"
                value={imgModalData.url}
                onChange={(e) => {
                  setImgUploadError('');
                  setImgModalData({ ...imgModalData, url: e.target.value });
                }}
                placeholder="https://example.com/photo.webp"
                style={{ width: '100%', minHeight: '42px', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: isMobile ? '16px' : '0.84rem', boxSizing: 'border-box' }}
              />
            </div>

            {/* Caption */}
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#09090B', marginBottom: '0.35rem' }}>
                Caption / Description Subtitle (Optional)
              </label>
              <input
                type="text"
                value={imgModalData.caption}
                onChange={(e) => setImgModalData({ ...imgModalData, caption: e.target.value })}
                placeholder="e.g. Ghana Education Service Assessment Scoring Table"
                style={{ width: '100%', minHeight: '42px', padding: '0.6rem 0.8rem', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: isMobile ? '16px' : '0.84rem', boxSizing: 'border-box' }}
              />
            </div>

            {/* Alignment & Width Controls */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#09090B', marginBottom: '0.35rem' }}>
                  Alignment &amp; Flow
                </label>
                <select
                  value={imgModalData.align}
                  onChange={(e) => setImgModalData({ ...imgModalData, align: e.target.value })}
                  style={{ width: '100%', minHeight: '42px', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: isMobile ? '15px' : '0.82rem', fontWeight: 700, background: '#FFFFFF' }}
                >
                  <option value="center">🎯 Centered (Default)</option>
                  <option value="left">⬅️ Float Left (Text Wraps Right)</option>
                  <option value="right">➡️ Float Right (Text Wraps Left)</option>
                  <option value="full">↔️ Full Width (100% Span)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: '#09090B', marginBottom: '0.35rem' }}>
                  Display Width
                </label>
                <select
                  value={imgModalData.width}
                  onChange={(e) => setImgModalData({ ...imgModalData, width: e.target.value })}
                  style={{ width: '100%', minHeight: '42px', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: isMobile ? '15px' : '0.82rem', fontWeight: 700, background: '#FFFFFF' }}
                >
                  <option value="80%">80% Width (Standard)</option>
                  <option value="full">100% Full Width</option>
                  <option value="medium">Medium (540px)</option>
                  <option value="small">Small Card (320px)</option>
                </select>
              </div>
            </div>

            {/* Preview Image Thumbnail if available */}
            {imgModalData.url && (
              <div style={{ background: '#F8FAFC', padding: '0.75rem', borderRadius: '10px', border: '1px solid #E2E8F0', textAlign: 'center' }}>
                <img
                  src={imgModalData.url}
                  alt="Thumbnail"
                  style={{ maxHeight: '110px', maxWidth: '100%', objectFit: 'contain', borderRadius: '8px' }}
                />
              </div>
            )}

            {/* Footer Actions */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid #E2E8F0', paddingTop: '0.9rem' }}>
              <button
                type="button"
                onClick={() => setImageModalOpen(false)}
                style={{ flex: isMobile ? 1 : 'initial', minHeight: '44px', padding: '0.6rem 1.15rem', borderRadius: '10px', background: '#F4F4F5', border: '1px solid #E4E4E7', color: '#27272A', fontWeight: 700, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={uploadingImg || !imgModalData.url.trim()}
                onClick={handleConfirmInsertImage}
                style={{
                  flex: isMobile ? 2 : 'initial',
                  minHeight: '44px',
                  padding: '0.6rem 1.4rem',
                  borderRadius: '10px',
                  background: uploadingImg || !imgModalData.url.trim() ? '#94A3B8' : 'linear-gradient(135deg, #0284C7, #0369A1)',
                  border: 'none',
                  color: '#FFFFFF',
                  fontWeight: 900,
                  fontSize: '0.88rem',
                  cursor: uploadingImg || !imgModalData.url.trim() ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  boxShadow: uploadingImg || !imgModalData.url.trim() ? 'none' : '0 4px 14px rgba(2, 132, 199, 0.35)'
                }}
              >
                <i className="fas fa-check"></i>
                <span>{uploadingImg ? 'Uploading...' : 'Insert Image'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default BlogManager;
