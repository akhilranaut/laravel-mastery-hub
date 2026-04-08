const topicSelect = document.getElementById('topicSelect');
const sidebarTopicTitle = document.getElementById('sidebarTopicTitle');
const sidebarTopicDescription = document.getElementById('sidebarTopicDescription');
const subtopicList = document.getElementById('subtopicList');
const contentTag = document.getElementById('contentTag');
const contentTitle = document.getElementById('contentTitle');
const contentSummary = document.getElementById('contentSummary');
const englishExplanation = document.getElementById('englishExplanation');
const detailedDescription = document.getElementById('detailedDescription');
const examplesGrid = document.getElementById('examplesGrid');
const primaryCode = document.getElementById('primaryCode');
const primaryCodeLabel = document.getElementById('primaryCodeLabel');
const copyBtn = document.getElementById('copyBtn');
const statusMessage = document.getElementById('statusMessage');

let catalog = [];

const fallbackSubtopic = {
    id: 'empty',
    label: 'Content not available yet',
    navHint: 'Add structured subtopic data to render it here.',
    summary: 'This topic does not have uploadable content yet.',
    explanation: {
        en: 'Create a subtopic entry with detailed explanations and practical example tiers.'
    },
    details: {
        en: 'This layout expects a hierarchy of main topic -> subtopic -> examples.'
    },
    examples: [
        {
            level: 'basic',
            title: 'Placeholder example',
            description: {
                en: 'Add your first code sample here.'
            },
            code: '// Add a code sample here'
        }
    ]
};

function setStatus(message = '') {
    statusMessage.textContent = message;
}

function getPrimaryExample(subtopic) {
    return subtopic.examples?.find((example) => example.level === 'real-world')
        || subtopic.examples?.find((example) => example.level === 'advanced')
        || subtopic.examples?.[0]
        || fallbackSubtopic.examples[0];
}

function createExampleCard(example) {
    const article = document.createElement('article');
    article.className = 'example-card';

    const level = document.createElement('span');
    level.className = 'example-level';
    level.textContent = example.level;

    const heading = document.createElement('h4');
    heading.textContent = example.title;

    const description = document.createElement('p');
    description.textContent = example.description?.en || '';

    const codeWrap = document.createElement('div');
    codeWrap.className = 'code-block';

    const toolbar = document.createElement('div');
    toolbar.className = 'code-toolbar';

    const label = document.createElement('span');
    label.className = 'code-label';
    label.textContent = `${example.level || 'example'} code`;

    toolbar.appendChild(label);

    const pre = document.createElement('pre');
    const code = document.createElement('code');
    code.textContent = example.code || '// Code example not available.';
    pre.appendChild(code);

    codeWrap.appendChild(toolbar);
    codeWrap.appendChild(pre);

    article.appendChild(level);
    article.appendChild(heading);
    article.appendChild(description);
    article.appendChild(codeWrap);

    return article;
}

function renderSubtopic(subtopic) {
    const safeSubtopic = subtopic || fallbackSubtopic;
    const primaryExample = getPrimaryExample(safeSubtopic);

    contentTag.textContent = safeSubtopic.levelLabel || 'Subtopic';
    contentTitle.textContent = safeSubtopic.label || fallbackSubtopic.label;
    contentSummary.textContent = safeSubtopic.summary || fallbackSubtopic.summary;
    englishExplanation.textContent = safeSubtopic.explanation?.en || fallbackSubtopic.explanation.en;
    detailedDescription.textContent = safeSubtopic.details?.en || fallbackSubtopic.details.en;
    primaryCode.textContent = primaryExample.code || fallbackSubtopic.examples[0].code;
    primaryCodeLabel.textContent = `${primaryExample.level || 'example'} snippet`;

    examplesGrid.innerHTML = '';

    (safeSubtopic.examples?.length ? safeSubtopic.examples : fallbackSubtopic.examples).forEach((example) => {
        examplesGrid.appendChild(createExampleCard(example));
    });

    Array.from(subtopicList.querySelectorAll('.subtopic-button')).forEach((button) => {
        button.classList.toggle('active', button.dataset.subtopicId === safeSubtopic.id);
    });
}

function renderSidebar(topicData) {
    sidebarTopicTitle.textContent = topicData.label;
    sidebarTopicDescription.textContent = topicData.description;
    subtopicList.innerHTML = '';

    if (!topicData.subtopics?.length) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.textContent = 'No subtopics found for this topic yet.';
        subtopicList.appendChild(emptyState);
        renderSubtopic(fallbackSubtopic);
        return;
    }

    topicData.subtopics.forEach((subtopic) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'subtopic-button';
        button.dataset.subtopicId = subtopic.id;

        const label = document.createElement('span');
        label.className = 'subtopic-label';
        label.textContent = subtopic.label;

        const meta = document.createElement('span');
        meta.className = 'subtopic-meta';
        meta.textContent = subtopic.navHint || 'Open this subtopic';

        button.appendChild(label);
        button.appendChild(meta);
        button.addEventListener('click', () => renderSubtopic(subtopic));

        subtopicList.appendChild(button);
    });

    renderSubtopic(topicData.subtopics[0]);
}

async function loadTopicFile(topicId) {
    const meta = catalog.find((item) => item.id === topicId);

    if (!meta) {
        throw new Error(`Unknown topic: ${topicId}`);
    }

    const response = await fetch(meta.file);

    if (!response.ok) {
        throw new Error(`Unable to load ${meta.file}`);
    }

    const data = await response.json();
    renderSidebar(data);
}

async function initializeApp() {
    setStatus('');

    try {
        const response = await fetch('data/catalog.json');

        if (!response.ok) {
            throw new Error('Unable to load topic catalog.');
        }

        catalog = await response.json();

        topicSelect.innerHTML = '';
        catalog.forEach((topic) => {
            const option = document.createElement('option');
            option.value = topic.id;
            option.textContent = topic.label;
            topicSelect.appendChild(option);
        });

        const initialTopicId = catalog[0]?.id;

        if (!initialTopicId) {
            throw new Error('No topics found in the catalog.');
        }

        topicSelect.value = initialTopicId;
        await loadTopicFile(initialTopicId);
    } catch (error) {
        setStatus(error.message);
        sidebarTopicTitle.textContent = 'Unable to load topics';
        sidebarTopicDescription.textContent = 'Check your JSON files and reload the page.';
        subtopicList.innerHTML = '<div class="empty-state">The catalog or topic files could not be loaded.</div>';
        renderSubtopic(fallbackSubtopic);
    }
}

async function copyCode() {
    const code = primaryCode.textContent.trim();

    if (!code) {
        setStatus('There is no code example to copy right now.');
        return;
    }

    try {
        await navigator.clipboard.writeText(code);
        const previousLabel = copyBtn.textContent;
        copyBtn.textContent = 'Copied';

        setTimeout(() => {
            copyBtn.textContent = previousLabel;
        }, 1200);
    } catch (error) {
        setStatus('Clipboard access failed in this browser session.');
    }
}

topicSelect.addEventListener('change', async (event) => {
    setStatus('');
    contentTitle.textContent = 'Loading topic content...';
    contentSummary.textContent = 'Switching the selected main topic.';

    try {
        await loadTopicFile(event.target.value);
    } catch (error) {
        setStatus(error.message);
        renderSubtopic(fallbackSubtopic);
    }
});

copyBtn.addEventListener('click', copyCode);
window.addEventListener('DOMContentLoaded', initializeApp);
