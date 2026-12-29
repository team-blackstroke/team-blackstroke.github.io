(function () {
  const LINUX_CHAPTERS = [
    {
      num: "01",
      title: "What Is Linux?",
      short: "What Is Linux?",
      html: `
        <p>You do <strong>not</strong> need any coding background, OOP, or prior terminal experience to learn Linux.</p>
        <p><strong>Linux</strong> is the engine (called the <strong>kernel</strong>) that sits between your computer's hardware (CPU, RAM, disk) and the programs you run. When people say "Linux," they usually mean a full operating system bundle called a <strong>distribution (distro)</strong> — like Ubuntu, Kali Linux, Parrot OS, or Arch.</p>
        <div class="bs-lh-example">
          <strong>Real-life example:</strong> Think of hardware as a car's wheels and engine, the <strong>Linux Kernel</strong> as the transmission translating driver commands to the wheels, the <strong>Shell (terminal)</strong> as the steering wheel, and a <strong>Distro</strong> as the finished car model (sports car vs. SUV).
        </div>
        <h3>GUI vs. Terminal (CLI)</h3>
        <ul>
          <li><strong>GUI (Graphical UI):</strong> Clicking folders and icons with a mouse. Great for browsing, slow for repeating tasks.</li>
          <li><strong>CLI (Terminal / Bash):</strong> Typing short text commands directly to the computer. Faster, scriptable, and essential for servers, networking, and CTFs.</li>
        </ul>
        <h3>The Linux Filesystem Map (Everything Starts at <code>/</code>)</h3>
        <p>Unlike Windows (<code>C:\</code>, <code>D:\</code>), Linux uses one single tree starting at <strong>root</strong> (<code>/</code>):</p>
        <div class="bs-lh-term"><span class="p">$</span> tree -L 1 /
<span class="o">/</span>
<span class="o">├── bin/</span>   <span class="c"># essential programs (ls, cat, cp)</span>
<span class="o">├── etc/</span>   <span class="c"># system config files (hosts, passwd)</span>
<span class="o">├── home/</span>  <span class="c"># personal user folders (/home/ali)</span>
<span class="o">├── root/</span>  <span class="c"># admin (root user) home folder</span>
<span class="o">├── tmp/</span>   <span class="c"># temporary scratch space (cleared on reboot)</span>
<span class="o">└── var/</span>   <span class="c"># logs, web server files (/var/log, /var/www)</span></div>
        <div class="bs-lh-tip"><strong>CTF / Security Tip:</strong> Whenever you gain shell access to a machine, check <code>/home</code> for user files, <code>/tmp</code> for writable space to drop notes/tools, and <code>/etc</code> for configuration clues.</div>
      `
    },
    {
      num: "02",
      title: "Navigating the Maze",
      short: "Navigating (pwd, ls, cd)",
      html: `
        <p>Before you can inspect files or run tools, you need to move around the terminal confidently without a mouse.</p>
        <div class="bs-lh-example">
          <strong>Real-life example:</strong> Imagine walking through dark rooms inside a building. <code>pwd</code> turns on your GPS ("Which room am I in?"), <code>ls</code> turns on the flashlight ("What is in this room?"), and <code>cd</code> walks through a doorway into another room.
        </div>
        <h3>The 3 Core Movement Commands</h3>
        <div class="bs-lh-term"><span class="p">$</span> pwd              <span class="c"># print working directory (where you are)</span>
<span class="o">/home/user</span>

<span class="p">$</span> ls -la           <span class="c"># list ALL files (l = details, a = hidden)</span>
<span class="o">drwxr-xr-x 2 user user 4096 .</span>
<span class="o">-rw-r--r-- 1 user user   42 .secret_flag.txt</span>
<span class="o">drwxr-xr-x 2 user user 4096 Desktop</span>

<span class="p">$</span> cd Desktop       <span class="c"># enter Desktop folder</span>
<span class="p">$</span> cd ..            <span class="c"># go UP one folder</span>
<span class="p">$</span> cd ~             <span class="c"># jump straight back to your home folder</span>
<span class="p">$</span> cd -             <span class="c"># toggle back to the previous folder</span></div>
        <h3>Absolute vs. Relative Paths</h3>
        <table class="bs-lh-table">
          <thead><tr><th>Type</th><th>Starts With</th><th>Example</th><th>Meaning</th></tr></thead>
          <tbody>
            <tr><td><strong>Absolute</strong></td><td><code>/</code></td><td><code>/etc/passwd</code></td><td>Exact address from root (works from anywhere)</td></tr>
            <tr><td><strong>Relative</strong></td><td>folder name or <code>./</code></td><td><code>./notes.txt</code></td><td>Measured from your current room</td></tr>
            <tr><td><strong>Hidden File</strong></td><td>dot <code>.</code></td><td><code>.bashrc</code></td><td>Invisible to plain <code>ls</code>; visible with <code>ls -a</code></td></tr>
          </tbody>
        </table>
        <div class="bs-lh-tip"><strong>Speed Habit:</strong> Press the <strong>Tab</strong> key halfway through typing any folder or file name — Linux auto-completes it so you never waste time on typos.</div>
      `
    },
    {
      num: "03",
      title: "Files & Folders",
      short: "Files & Folders",
      html: `
        <p>Creating, moving, reading, and identifying files in Linux relies on tiny two-letter commands that each do one job well.</p>
        <div class="bs-lh-example">
          <strong>Real-life example:</strong> Think of your workspace like a physical desk. <code>mkdir</code> puts a new drawer on the desk, <code>touch</code> lays down a blank sheet of paper, <code>cp</code> photocopies it, <code>mv</code> slides it to another drawer (or sticks a new label on it), and <code>rm</code> sends it straight to the shredder — <strong>no Recycle Bin!</strong>
        </div>
        <h3>Manage Files &amp; Folders</h3>
        <div class="bs-lh-term"><span class="p">$</span> mkdir -p labs/week1/notes   <span class="c"># -p creates missing parent folders</span>
<span class="p">$</span> touch labs/week1/todo.txt   <span class="c"># create empty file</span>
<span class="p">$</span> cp todo.txt backup.txt      <span class="c"># copy file (use cp -r for folders)</span>
<span class="p">$</span> mv backup.txt old.txt       <span class="c"># rename or move file</span>
<span class="p">$</span> rm old.txt                  <span class="c"># permanently delete file</span>
<span class="p">$</span> rm -rf myfolder             <span class="c"># delete folder + contents (CAREFUL!)</span></div>
        <h3>Peek Inside Without Guessing</h3>
        <table class="bs-lh-table">
          <thead><tr><th>Command</th><th>What It Does</th><th>Best When</th></tr></thead>
          <tbody>
            <tr><td><code>cat file</code></td><td>Dumps entire file to screen</td><td>Short text files</td></tr>
            <tr><td><code>less file</code></td><td>Scrollable viewer (press <code>q</code> to quit)</td><td>Long logs or wordlists</td></tr>
            <tr><td><code>head -n 10 file</code></td><td>Shows first 10 lines</td><td>Checking headers/format</td></tr>
            <tr><td><code>tail -f app.log</code></td><td>Live-follows new lines as they arrive</td><td>Monitoring active logs</td></tr>
            <tr><td><code>file mystery</code></td><td>Reveals true file type ignoring extension</td><td>CTFs &amp; renamed files</td></tr>
          </tbody>
        </table>
        <div class="bs-lh-tip"><strong>CTF / Security Tip:</strong> Never trust a file extension like <code>.jpg</code> or <code>.txt</code>. Running <code>file suspicious.jpg</code> often exposes that it is actually a hidden ZIP archive, PNG image, or ELF binary.</div>
      `
    },
    {
      num: "04",
      title: "Finding Things Fast",
      short: "Finding (grep & find)",
      html: `
        <p>When a server or CTF challenge hands you 10,000 log lines and 500 folders, scrolling manually is impossible. Meet the two search powerhouses: <code>grep</code> (search <strong>inside</strong> files) and <code>find</code> (search <strong>for</strong> files).</p>
        <div class="bs-lh-example">
          <strong>Real-life example:</strong> In a library, <code>find</code> asks the librarian <em>"Which books have 'security' in their title or were printed today?"</em>. <code>grep</code> opens those books and asks <em>"Which pages contain the word 'password'?"</em>.
        </div>
        <h3><code>grep</code> — Search Text Inside Files</h3>
        <div class="bs-lh-term"><span class="p">$</span> grep "error" server.log       <span class="c"># exact match</span>
<span class="p">$</span> grep -i "flag" notes.txt      <span class="c"># -i ignores UPPER/lower case</span>
<span class="p">$</span> grep -rn "API_KEY" ./project  <span class="c"># -r recursive, -n line numbers</span>
<span class="p">$</span> grep -v "DEBUG" app.log       <span class="c"># -v hides lines containing DEBUG</span></div>
        <h3><code>find</code> — Locate Files &amp; Folders</h3>
        <div class="bs-lh-term"><span class="p">$</span> find / -name "flag.txt" 2>/dev/null   <span class="c"># find by exact name</span>
<span class="p">$</span> find . -iname "*.conf"                <span class="c"># wildcard, case-insensitive</span>
<span class="p">$</span> find . -type f -size +10M             <span class="c"># files larger than 10 MB</span>
<span class="p">$</span> find / -perm -4000 2>/dev/null        <span class="c"># find SUID binaries</span></div>
        <h3>Wildcards &amp; Helper Commands</h3>
        <ul>
          <li><code>*</code> matches <strong>any number</strong> of characters (<code>*.txt</code> matches every text file).</li>
          <li><code>?</code> matches <strong>one single</strong> character (<code>log?.txt</code> matches <code>log1.txt</code>, not <code>log10.txt</code>).</li>
          <li><code>which python3</code> shows the exact folder path where an installed program lives.</li>
        </ul>
        <div class="bs-lh-tip"><strong>Why <code>2&gt;/dev/null</code>?</strong> Searching <code>/</code> prints hundreds of noisy "Permission denied" errors. Adding <code>2&gt;/dev/null</code> throws those error messages into a black hole so only real matches appear.</div>
      `
    },
    {
      num: "05",
      title: "Pipes & Redirection",
      short: "Pipes & Redirection",
      html: `
        <p>Every Linux command has three invisible tubes: <strong>Standard Input (0)</strong>, <strong>Standard Output (1)</strong>, and <strong>Standard Error (2)</strong>. Redirection and pipes let you connect simple commands into custom mini-programs in one line.</p>
        <div class="bs-lh-example">
          <strong>Real-life example:</strong> Imagine a factory assembly line. Station 1 washes the apples, passes them down a conveyor belt (the pipe <code>|</code>) to Station 2 to slice them, then drops the finished slices into a box (<code>&gt; output.txt</code>).
        </div>
        <h3>Redirect Symbols</h3>
        <table class="bs-lh-table">
          <thead><tr><th>Symbol</th><th>What It Does</th><th>Example</th></tr></thead>
          <tbody>
            <tr><td><code>&gt;</code></td><td>Write output to file (<strong>overwrites</strong> old content)</td><td><code>ls &gt; list.txt</code></td></tr>
            <tr><td><code>&gt;&gt;</code></td><td><strong>Append</strong> output to bottom of file</td><td><code>echo "hi" &gt;&gt; list.txt</code></td></tr>
            <tr><td><code>2&gt;</code></td><td>Redirect <strong>errors only</strong></td><td><code>find / -name x 2&gt;/dev/null</code></td></tr>
            <tr><td><code>|</code></td><td>Send left command's output as right command's input</td><td><code>cat log | grep "FAIL"</code></td></tr>
          </tbody>
        </table>
        <h3>Real Chaining Example (Count Top IPs in a Log)</h3>
        <div class="bs-lh-term"><span class="p">$</span> cat access.log | cut -d " " -f 1 | sort | uniq -c | sort -rn | head -n 5
<span class="o">   142 192.168.1.50</span>
<span class="o">    39 10.0.0.14</span>
<span class="o">    12 10.0.0.8</span></div>
        <p>Read that chain left-to-right: read log &rarr; grab column 1 (IP) &rarr; sort alphabetically &rarr; count duplicates (<code>uniq -c</code>) &rarr; sort biggest-first (<code>-rn</code>) &rarr; show top 5.</p>
        <div class="bs-lh-tip"><strong>Quick Count:</strong> Append <code>| wc -l</code> to almost any command to count how many lines it returned (for example, <code>ls | wc -l</code> counts files in a folder).</div>
      `
    },
    {
      num: "06",
      title: "Users & Permissions",
      short: "Users & Permissions",
      html: `
        <p>Linux is built from the ground up to keep multiple users from touching each other's files. Every file belongs to a <strong>User (owner)</strong> and a <strong>Group</strong>, and carries permission rules for three audiences: <strong>Owner</strong>, <strong>Group</strong>, and <strong>Others</strong>.</p>
        <div class="bs-lh-example">
          <strong>Real-life example:</strong> Think of a notebook in a classroom. You (<strong>Owner</strong>) can read and write in it. Your project team (<strong>Group</strong>) can read it. Everyone else in class (<strong>Others</strong>) gets zero access.
        </div>
        <h3>Reading <code>ls -l</code> Output</h3>
        <div class="bs-lh-term"><span class="p">$</span> ls -l script.sh
<span class="o">-rwxr-xr-- 1 ali devs 248 Dec 29 script.sh</span>
<span class="c"> │└┬┘└┬┘└┬┘</span>
<span class="c"> │ │  │  └── Others: r-- (read only = 4)</span>
<span class="c"> │ │  └───── Group:  r-x (read + execute = 5)</span>
<span class="c"> │ └──────── Owner:  rwx (read + write + execute = 7)</span>
<span class="c"> └────────── Type: - (file), d (directory), l (symlink)</span></div>
        <h3>The 4-2-1 Permission Math</h3>
        <table class="bs-lh-table">
          <thead><tr><th>Letter</th><th>Number</th><th>On a File</th><th>On a Folder</th></tr></thead>
          <tbody>
            <tr><td><code>r</code> (read)</td><td><strong>4</strong></td><td>View contents</td><td>List names inside (<code>ls</code>)</td></tr>
            <tr><td><code>w</code> (write)</td><td><strong>2</strong></td><td>Edit/modify</td><td>Create or delete files</td></tr>
            <tr><td><code>x</code> (execute)</td><td><strong>1</strong></td><td>Run as program</td><td>Enter folder (<code>cd</code>)</td></tr>
          </tbody>
        </table>
        <div class="bs-lh-term"><span class="p">$</span> whoami && id             <span class="c"># check current user &amp; groups</span>
<span class="p">$</span> chmod +x script.sh       <span class="c"># make a script runnable</span>
<span class="p">$</span> chmod 600 id_rsa         <span class="c"># owner rw only (required for SSH keys!)</span>
<span class="p">$</span> chmod 755 app.py         <span class="c"># owner rwx, everyone else rx</span>
<span class="p">$</span> sudo -l                  <span class="c"># list commands you may run as root</span></div>
        <div class="bs-lh-tip"><strong>CTF / Security Tip:</strong> Always check <code>sudo -l</code> first on a Linux target. If a binary has the <strong>SUID bit</strong> (<code>s</code> instead of <code>x</code>, e.g., <code>-rwsr-xr-x</code>), it runs with its owner's powers — often <code>root</code>!</div>
      `
    },
    {
      num: "07",
      title: "Reading & Editing Text",
      short: "Text, Editors & Encoding",
      html: `
        <p>In Linux, almost everything — configs, web pages, scripts, logs — is plain text. Knowing one simple editor, one escape route from Vim, and a few text decoders covers 90% of day-to-day work.</p>
        <div class="bs-lh-example">
          <strong>Real-life example:</strong> <code>nano</code> is like Notepad with a cheat sheet taped to the bottom of your monitor. <code>vim</code> is like driving a manual race car — faster once practiced, confusing the first time you get trapped inside!
        </div>
        <h3>Editors Without Panic</h3>
        <ul>
          <li><strong>Nano (beginner-friendly):</strong> Run <code>nano notes.txt</code>. Bottom shortcuts use <code>^</code> meaning <strong>Ctrl</strong>: <code>Ctrl+O</code> + Enter saves, <code>Ctrl+X</code> exits.</li>
          <li><strong>Vim survival kit:</strong> Press <code>Esc</code>, then type <code>:q!</code> + Enter to quit without saving, or <code>:wq</code> + Enter to save and quit.</li>
        </ul>
        <h3>Text Slicing &amp; CTF Decoding Tools</h3>
        <div class="bs-lh-term"><span class="p">$</span> echo "hello:world" | cut -d ":" -f 2   <span class="c"># split on ':' grab field 2</span>
<span class="o">world</span>

<span class="p">$</span> echo "aGVsbG8=" | base64 -d            <span class="c"># decode Base64 text</span>
<span class="o">hello</span>

<span class="p">$</span> strings mystery.bin | grep -i "flag"   <span class="c"># extract readable text from binary</span>
<span class="p">$</span> awk '{print $1, $4}' access.log        <span class="c"># print columns 1 and 4</span>
<span class="p">$</span> diff old.conf new.conf                 <span class="c"># compare two files line by line</span></div>
        <div class="bs-lh-tip"><strong>Easy Win:</strong> <code>echo "text" &gt; file.txt</code> works even without opening an editor whenever you just need to write a quick one-line note or config snippet.</div>
      `
    },
    {
      num: "08",
      title: "Processes & Services",
      short: "Processes & Services",
      html: `
        <p>Every running app, background daemon, or stuck command is a <strong>process</strong> stamped with a unique numeric ID called a <strong>PID</strong>.</p>
        <div class="bs-lh-example">
          <strong>Real-life example:</strong> <code>ps aux</code> is like opening Windows Task Manager inside text. Every row has an order number (PID); if one kitchen order freezes, you call <code>kill &lt;PID&gt;</code> to cancel just that ticket without restarting the whole restaurant.
        </div>
        <h3>Inspect &amp; Stop Programs</h3>
        <div class="bs-lh-term"><span class="p">$</span> ps aux | grep python    <span class="c"># find running Python scripts + PID</span>
<span class="p">$</span> top                     <span class="c"># live CPU/RAM monitor (press q to quit)</span>
<span class="p">$</span> kill 1428               <span class="c"># ask PID 1428 to close politely</span>
<span class="p">$</span> kill -9 1428            <span class="c"># force-kill immediately if frozen</span></div>
        <h3>Background Jobs &amp; Keyboard Shortcuts</h3>
        <table class="bs-lh-table">
          <thead><tr><th>Action</th><th>Shortcut / Command</th><th>Effect</th></tr></thead>
          <tbody>
            <tr><td>Cancel running command</td><td><code>Ctrl + C</code></td><td>Stops it completely</td></tr>
            <tr><td>Pause running command</td><td><code>Ctrl + Z</code></td><td>Suspends it into background</td></tr>
            <tr><td>Start in background</td><td><code>sleep 60 &amp;</code></td><td>Runs while keeping terminal free</td></tr>
            <tr><td>List / resume jobs</td><td><code>jobs</code> / <code>fg %1</code></td><td>Inspect or bring job #1 to front</td></tr>
          </tbody>
        </table>
        <h3>Services &amp; Scheduled Tasks</h3>
        <div class="bs-lh-term"><span class="p">$</span> sudo systemctl status ssh     <span class="c"># check if SSH service is running</span>
<span class="p">$</span> sudo systemctl start nginx    <span class="c"># start a service (stop / restart)</span>
<span class="p">$</span> crontab -l                    <span class="c"># view scheduled auto-run jobs</span></div>
        <div class="bs-lh-tip"><strong>CTF / Security Tip:</strong> Strange cron jobs (<code>crontab -l</code> or <code>cat /etc/crontab</code>) are one of the most common privilege-escalation clues on Linux machines.</div>
      `
    },
    {
      num: "09",
      title: "Networking Essentials",
      short: "Networking Essentials",
      html: `
        <p>Whether you're connecting to a remote lab server, troubleshooting a home router, or mapping open ports, Linux ships with built-in networking tools ready out of the box.</p>
        <div class="bs-lh-example">
          <strong>Real-life example:</strong> An <strong>IP address</strong> is a building's street address, while a <strong>Port number</strong> is the apartment door inside it (port 22 = SSH, port 80 = HTTP web, port 443 = HTTPS secure web).
        </div>
        <h3>Everyday Network Commands</h3>
        <div class="bs-lh-term"><span class="p">$</span> ip a                         <span class="c"># show your IP addresses &amp; interfaces</span>
<span class="p">$</span> ping -c 4 8.8.8.8            <span class="c"># test connectivity (stop after 4 pings)</span>
<span class="p">$</span> curl -I https://example.com  <span class="c"># fetch HTTP response headers only</span>
<span class="p">$</span> wget http://site/tool.sh     <span class="c"># download a file to current folder</span>
<span class="p">$</span> ss -tulpn                    <span class="c"># list open listening ports + processes</span></div>
        <h3>Remote Access &amp; Hostnames</h3>
        <div class="bs-lh-term"><span class="p">$</span> ssh user@10.10.10.5                  <span class="c"># remote terminal login</span>
<span class="p">$</span> ssh -i mykey.pem user@10.10.10.5     <span class="c"># login with private key</span>
<span class="p">$</span> scp notes.txt user@10.10.10.5:/tmp/  <span class="c"># copy file over SSH</span>
<span class="p">$</span> cat /etc/hosts                       <span class="c"># local IP-to-domain overrides</span></div>
        <div class="bs-lh-tip"><strong>Quick Check:</strong> If a lab gives you a box IP plus a domain like <code>portal.thm</code> that won't load in your browser, add <code>10.10.10.5 portal.thm</code> as a line in <code>/etc/hosts</code> using <code>sudo nano /etc/hosts</code>.</div>
      `
    },
    {
      num: "10",
      title: "Linux Cheat Sheet",
      short: "Linux Cheat Sheet",
      html: `
        <p>Keep this single page open (or hit <strong>Print / Save PDF</strong> above) as a desk reference whenever you practice on Linux, labs, or CTFs.</p>
        <table class="bs-lh-table">
          <thead><tr><th>Task</th><th>Commands</th></tr></thead>
          <tbody>
            <tr><td><strong>Move &amp; View</strong></td><td><code>pwd</code>, <code>ls -la</code>, <code>cd ..</code>, <code>cd ~</code>, <code>cd -</code>, <code>tree</code></td></tr>
            <tr><td><strong>Files</strong></td><td><code>mkdir -p</code>, <code>touch</code>, <code>cp -r</code>, <code>mv</code>, <code>rm -rf</code>, <code>cat</code>, <code>less</code>, <code>head</code>, <code>tail -f</code>, <code>file</code></td></tr>
            <tr><td><strong>Search</strong></td><td><code>grep -irn</code>, <code>find / -name "*" 2&gt;/dev/null</code>, <code>which</code></td></tr>
            <tr><td><strong>Pipes &amp; Text</strong></td><td><code>|</code>, <code>&gt;</code>, <code>&gt;&gt;</code>, <code>wc -l</code>, <code>sort</code>, <code>uniq -c</code>, <code>cut</code>, <code>awk</code>, <code>strings</code>, <code>base64 -d</code></td></tr>
            <tr><td><strong>Permissions</strong></td><td><code>whoami</code>, <code>id</code>, <code>chmod +x</code>, <code>chmod 600</code>, <code>chmod 755</code>, <code>sudo -l</code></td></tr>
            <tr><td><strong>Processes</strong></td><td><code>ps aux</code>, <code>top</code>, <code>kill -9 PID</code>, <code>jobs</code>, <code>systemctl status</code>, <code>crontab -l</code></td></tr>
            <tr><td><strong>Network</strong></td><td><code>ip a</code>, <code>ping -c 4</code>, <code>curl -I</code>, <code>wget</code>, <code>ss -tulpn</code>, <code>ssh</code>, <code>scp</code></td></tr>
            <tr><td><strong>Help</strong></td><td><code>man ls</code> (manual page), <code>ls --help</code>, <code>history</code>, <code>clear</code> (<code>Ctrl+L</code>)</td></tr>
          </tbody>
        </table>
        <h3>Starter Bash Script (First 5 Lines)</h3>
        <div class="bs-lh-term"><span class="p">$</span> cat greet.sh
<span class="c">#!/bin/bash</span>
<span class="o">echo "User: $(whoami) | Host: $(hostname)"</span>
<span class="o">echo "Current folder: $(pwd)"</span>

<span class="p">$</span> chmod +x greet.sh && ./greet.sh
<span class="o">User: ali | Host: lab-box</span>
<span class="o">Current folder: /home/ali</span></div>
        <div class="bs-lh-example">
          <strong>Getting Unstuck Rule:</strong> Don't memorize flags — memorize <em>what exists</em>. Whenever you forget a flag, run <code>command --help | head -n 25</code> or <code>man command</code> (press <code>/keyword</code> to search inside <code>man</code>, and <code>q</code> to quit).
        </div>
      `
    }
  ];

  function injectStyles() {
    if (document.getElementById("bs-linux-style")) return;
    const style = document.createElement("style");
    style.id = "bs-linux-style";
    style.textContent = `
      html body .bs-lh-active-tab,
      html body .bs-lh-inactive-tab {
        padding: var(--bs-pill-pad, 8px 14px) !important;
        border-radius: var(--bs-pill-rad, 8px) !important;
        font-family: var(--bs-pill-font, inherit) !important;
        font-size: var(--bs-pill-size, 0.82rem) !important;
        font-weight: var(--bs-pill-weight, 600) !important;
        line-height: 1.2 !important;
        border-width: 1px !important;
        border-style: solid !important;
        box-shadow: none !important;
        appearance: none !important;
        -webkit-appearance: none !important;
        opacity: 1 !important;
        cursor: pointer !important;
        pointer-events: auto !important;
        transition: all 0.16s ease !important;
      }
      html body .bs-lh-active-tab {
        background: rgba(255, 255, 255, 0.05) !important;
        color: var(--nav-accent-bright, var(--gold-bright, #f5c542)) !important;
        border-color: var(--nav-accent, var(--gold, #d4a017)) !important;
      }
      html body .bs-lh-inactive-tab {
        background: rgba(255, 255, 255, 0.015) !important;
        color: #a89f9d !important;
        border-color: rgba(255, 255, 255, 0.14) !important;
      }
      html body .bs-lh-inactive-tab:hover {
        background: rgba(255, 255, 255, 0.05) !important;
        color: #f4f4f5 !important;
        border-color: rgba(255, 255, 255, 0.28) !important;
      }
      #bs-linux-chapters {
        display: none;
        flex-direction: column;
        gap: 6px;
        margin-top: 8px;
      }
      .bs-lh-ch-item {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid transparent;
        background: transparent;
        color: #b4a9ab;
        font-family: inherit;
        font-size: 0.86rem;
        text-align: left;
        cursor: pointer;
        transition: all 0.16s ease;
      }
      .bs-lh-ch-item:hover {
        color: #f4f4f5;
        background: rgba(255,255,255,0.04);
        border-color: rgba(255,255,255,0.12);
      }
      .bs-lh-ch-item.is-active {
        color: var(--nav-accent-bright, var(--gold-bright, #f5c542));
        border-color: var(--nav-accent, var(--gold, #d4a017));
        background: rgba(255,255,255,0.05);
        font-weight: 600;
      }
      .bs-lh-ch-num {
        font-family: "JetBrains Mono", Consolas, monospace;
        font-size: 0.72rem;
        opacity: 0.75;
        flex-shrink: 0;
      }
      html body #bs-linux-paper {
        display: none;
        width: 100% !important;
        max-width: 740px !important;
        height: auto !important;
        min-height: fit-content !important;
        max-height: none !important;
        flex: 0 0 auto !important;
        align-self: flex-start !important;
        margin: 0 auto 28px !important;
        padding: 36px 42px 32px !important;
        background: #fdfdfc !important;
        color: #18181b !important;
        border-radius: 6px !important;
        box-shadow: 0 18px 50px rgba(0, 0, 0, 0.55) !important;
        font-family: Georgia, "Times New Roman", serif;
        line-height: 1.68;
        box-sizing: border-box !important;
        overflow: visible !important;
      }
      #bs-linux-paper .bs-lh-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-family: "Inter", Arial, sans-serif;
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #6b7280;
        padding-bottom: 12px;
        margin-bottom: 22px;
        border-bottom: 1px solid #e5e7eb;
      }
      #bs-linux-paper h1 {
        margin: 0 0 18px;
        font-family: "Inter", Arial, sans-serif;
        font-size: 1.95rem;
        line-height: 1.2;
        color: #111827;
        letter-spacing: -0.02em;
      }
      #bs-linux-paper h3 {
        margin: 22px 0 8px;
        font-family: "Inter", Arial, sans-serif;
        font-size: 1.02rem;
        color: #881337;
      }
      #bs-linux-paper p {
        margin: 0 0 14px;
        font-size: 0.98rem;
      }
      #bs-linux-paper ul {
        margin: 0 0 14px;
        padding-left: 22px;
        font-size: 0.96rem;
      }
      #bs-linux-paper li {
        margin-bottom: 6px;
      }
      #bs-linux-paper code {
        font-family: "JetBrains Mono", Consolas, monospace;
        font-size: 0.85em;
        background: #f1f5f9;
        color: #0f172a;
        padding: 1px 5px;
        border-radius: 4px;
      }
      #bs-linux-paper .bs-lh-example {
        background: #f4f4f5;
        border-left: 4px solid var(--nav-accent, var(--gold, #d4a017));
        padding: 12px 16px;
        margin: 18px 0;
        border-radius: 0 6px 6px 0;
        font-family: "Inter", Arial, sans-serif;
        font-size: 0.89rem;
        line-height: 1.55;
        color: #1f2937;
      }
      #bs-linux-paper .bs-lh-tip {
        background: #fffbeb;
        border: 1px solid #fde68a;
        border-left: 4px solid #d97706;
        padding: 11px 15px;
        margin: 18px 0 6px;
        border-radius: 0 6px 6px 0;
        font-family: "Inter", Arial, sans-serif;
        font-size: 0.86rem;
        line-height: 1.5;
        color: #78350f;
      }
      #bs-linux-paper .bs-lh-term {
        background: #111113;
        color: #e4e4e7;
        font-family: "JetBrains Mono", Consolas, monospace;
        font-size: 0.8rem;
        line-height: 1.55;
        padding: 14px 16px;
        margin: 14px 0 18px;
        border-radius: 7px;
        white-space: pre-wrap;
        overflow-x: auto;
        border: 1px solid #27272a;
      }
      #bs-linux-paper .bs-lh-term .p { color: #f59e0b; font-weight: 700; }
      #bs-linux-paper .bs-lh-term .o { color: #d4d4d8; }
      #bs-linux-paper .bs-lh-term .c { color: #86efac; }
      #bs-linux-paper .bs-lh-table {
        width: 100%;
        border-collapse: collapse;
        margin: 14px 0 18px;
        font-family: "Inter", Arial, sans-serif;
        font-size: 0.84rem;
      }
      #bs-linux-paper .bs-lh-table th,
      #bs-linux-paper .bs-lh-table td {
        border: 1px solid #e5e7eb;
        padding: 8px 10px;
        text-align: left;
        vertical-align: top;
      }
      #bs-linux-paper .bs-lh-table th {
        background: #f8fafc;
        color: #111827;
        font-weight: 700;
      }
      .bs-lh-pager {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 28px;
        padding-top: 14px;
        border-top: 1px solid #e5e7eb;
        font-family: "Inter", Arial, sans-serif;
      }
      .bs-lh-pager button {
        padding: 8px 14px;
        border-radius: 6px;
        border: 1px solid #d4d4d8;
        background: #f4f4f5;
        color: #18181b;
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;
      }
      .bs-lh-pager button:hover:not(:disabled) {
        background: #e4e4e7;
      }
      .bs-lh-pager button:disabled {
        opacity: 0.35;
        cursor: default;
      }
    `;
    document.head.appendChild(style);
  }

  function findLeafByRegex(regex, root) {
    const scope = root || document.body;
    const all = scope.querySelectorAll("button, a, div, span, h1, h2, h3, h4, p");
    for (const el of all) {
      if (el.children.length === 0 && regex.test((el.textContent || "").trim())) {
        return el;
      }
    }
    for (const el of all) {
      if (regex.test((el.textContent || "").trim())) {
        return el;
      }
    }
    return null;
  }

  function findCommonAncestor(els) {
    const valid = els.filter(Boolean);
    if (valid.length < 2) return null;
    let cur = valid[0].parentElement;
    while (cur) {
      if (valid.every((e) => cur.contains(e))) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function directChildOf(parent, descendant) {
    let cur = descendant;
    while (cur && cur.parentElement !== parent) {
      cur = cur.parentElement;
    }
    return cur;
  }

  function findPaperContainer() {
    const marker = findLeafByRegex(/^BLACKSTROKE\s+DSA\s+HANDBOOK$/i);
    if (!marker) return null;
    let cur = marker;
    while (cur && cur.parentElement && cur.parentElement !== document.body) {
      const bg = getComputedStyle(cur).backgroundColor || "";
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
        if (r > 210 && g > 210 && b > 210) {
          return cur;
        }
      }
      cur = cur.parentElement;
    }
    return marker.parentElement ? marker.parentElement.parentElement : null;
  }

  function printLinuxChapter(idx) {
    const ch = LINUX_CHAPTERS[idx] || LINUX_CHAPTERS[0];
    const w = window.open("", "_blank", "width=850,height=900");
    if (!w) {
      alert("Please allow pop-ups in your browser to print or save as PDF.");
      return;
    }
    const cleanHtml = ch.html;
    const headOpen = "<" + "head>";
    const headClose = "</" + "head>";
    const bodyOpen = "<" + "body>";
    const bodyClose = "</" + "body>";
    const htmlOpen = "<!DOCTYPE html><html>";
    const htmlClose = "</html>";

    const doc = [
      htmlOpen, headOpen,
      '<meta charset="utf-8" /><title>Chapter ' + ch.num + ' - ' + ch.title + ' | BLACKSTROKE Linux Handbook</title>',
      '<style>',
      'body{font-family:Georgia,serif;color:#18181b;max-width:740px;margin:28px auto;padding:0 24px;line-height:1.68;}',
      '.meta{display:flex;justify-content:space-between;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;border-bottom:1px solid #d1d5db;padding-bottom:10px;margin-bottom:20px;}',
      'h1{font-family:Arial,sans-serif;font-size:28px;margin:0 0 16px;color:#111827;}',
      'h3{font-family:Arial,sans-serif;font-size:15px;margin:20px 0 8px;color:#881337;}',
      'code{font-family:Consolas,monospace;font-size:.86em;background:#f1f5f9;padding:1px 4px;border-radius:3px;}',
      '.bs-lh-example{background:#f4f4f5;border-left:4px solid #b45309;padding:12px 14px;margin:16px 0;font-family:Arial,sans-serif;font-size:13px;page-break-inside:avoid;}',
      '.bs-lh-tip{background:#fffbeb;border:1px solid #fde68a;border-left:4px solid #d97706;padding:10px 14px;margin:16px 0;font-family:Arial,sans-serif;font-size:13px;color:#78350f;page-break-inside:avoid;}',
      '.bs-lh-term{background:#111113;color:#e4e4e7;font-family:Consolas,monospace;font-size:12px;line-height:1.5;padding:12px 14px;margin:12px 0;border-radius:6px;white-space:pre-wrap;page-break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact;}',
      '.bs-lh-term .p{color:#f59e0b;font-weight:700;}.bs-lh-term .c{color:#86efac;}',
      '.bs-lh-table{width:100%;border-collapse:collapse;margin:14px 0;font-family:Arial,sans-serif;font-size:12.5px;page-break-inside:avoid;}',
      '.bs-lh-table th,.bs-lh-table td{border:1px solid #d1d5db;padding:7px 9px;text-align:left;}',
      '.bs-lh-table th{background:#f8fafc;}',
      '@media print{body{margin:0;padding:12px;}}',
      '</style>',
      headClose, bodyOpen,
      '<div class="meta"><span>BLACKSTROKE LINUX HANDBOOK</span><span>CHAPTER ' + (idx + 1) + ' OF ' + LINUX_CHAPTERS.length + '</span></div>',
      '<h1>' + ch.title + '</h1>',
      cleanHtml,
      bodyClose, htmlClose
    ].join("");

    w.document.open();
    w.document.write(doc);
    w.document.close();
    w.focus();
    setTimeout(function () { w.print(); }, 200);
  }

  function init() {
    const dsaBtn = findLeafByRegex(/^DSA\s+Handbook$/i);
    const pythonBtn = findLeafByRegex(/^Python\s*\(Soon\)$/i);
    const linuxBtn = findLeafByRegex(/^Linux\s*\(Soon\)$/i);
    const networksBtn = findLeafByRegex(/^Networks\s*\(Soon\)$/i);
    if (!dsaBtn || !pythonBtn || !linuxBtn) return;

    injectStyles();

    // 1. Reorder tabs: DSA Handbook | Linux Handbook | Python (Soon) | Networks (Soon)
    const tabBar = findCommonAncestor([dsaBtn, pythonBtn, linuxBtn, networksBtn]);
    if (tabBar) {
      const order = [dsaBtn, linuxBtn, pythonBtn, networksBtn].filter(Boolean);
      order.forEach(function (el) {
        const node = directChildOf(tabBar, el);
        if (node) tabBar.appendChild(node);
      });
    }

    // Upgrade "Linux (Soon)" -> active clickable "Linux Handbook"
    linuxBtn.textContent = "Linux Handbook";
    linuxBtn.removeAttribute("disabled");
    linuxBtn.removeAttribute("aria-disabled");
    const baseCS = getComputedStyle(dsaBtn);
    [dsaBtn, linuxBtn].forEach(function (el) {
      if (baseCS.padding && baseCS.padding !== "0px") el.style.setProperty("--bs-pill-pad", baseCS.padding);
      if (baseCS.borderRadius && baseCS.borderRadius !== "0px") el.style.setProperty("--bs-pill-rad", baseCS.borderRadius);
      if (baseCS.fontFamily) el.style.setProperty("--bs-pill-font", baseCS.fontFamily);
      if (baseCS.fontSize) el.style.setProperty("--bs-pill-size", baseCS.fontSize);
      if (baseCS.fontWeight) el.style.setProperty("--bs-pill-weight", baseCS.fontWeight);
    });

    const stateClassRe = /^(is-)?(active|selected|current)$/i;
    const savedStateClasses = Array.from(dsaBtn.classList).filter(function (c) {
      return stateClassRe.test(c);
    });

    function syncTabButtons(activeTrack) {
      if (activeTrack === "linux") {
        savedStateClasses.forEach(function (c) {
          dsaBtn.classList.remove(c);
          linuxBtn.classList.add(c);
        });
        dsaBtn.classList.remove("bs-lh-active-tab");
        dsaBtn.classList.add("bs-lh-inactive-tab");
        linuxBtn.classList.remove("bs-lh-inactive-tab");
        linuxBtn.classList.add("bs-lh-active-tab");
      } else {
        savedStateClasses.forEach(function (c) {
          dsaBtn.classList.add(c);
          linuxBtn.classList.remove(c);
        });
        linuxBtn.classList.remove("bs-lh-active-tab");
        linuxBtn.classList.add("bs-lh-inactive-tab");
        dsaBtn.classList.remove("bs-lh-inactive-tab");
        dsaBtn.classList.add("bs-lh-active-tab");
      }
    }

    // 2. Locate sidebar heading, DSA chapter list, reader header, print btn, and white PDF paper
    const sidebarTitleEl = findLeafByRegex(/^DSA\s+CHAPTERS\s*\(\d+\)$/i);
    const dsaSidebarTitle = sidebarTitleEl ? sidebarTitleEl.textContent : "DSA CHAPTERS (10)";
    const readerTitleEl = findLeafByRegex(/^Chapter\s+\d+\s+of\s+\d+/i);
    const printBtn = findLeafByRegex(/^Print\s*\/\s*Save\s*PDF$/i);
    const dsaPaperEl = findPaperContainer();

    // Locate the container or individual siblings holding DSA chapters
    let dsaListParent = null;
    let dsaSiblings = [];
    if (sidebarTitleEl && sidebarTitleEl.parentElement) {
      const firstCh = findLeafByRegex(/^What\s+Is\s+DSA\?$/i, sidebarTitleEl.parentElement.parentElement);
      if (firstCh) {
        let p = firstCh.parentElement;
        while (p && p !== sidebarTitleEl.parentElement && !p.contains(sidebarTitleEl)) {
          if (p.children.length >= 5) {
            dsaListParent = p;
            break;
          }
          p = p.parentElement;
        }
      }
      if (!dsaListParent) {
        const parent = sidebarTitleEl.parentElement;
        dsaSiblings = Array.from(parent.children).filter(function (c) {
          return c !== sidebarTitleEl && !c.contains(sidebarTitleEl);
        });
      }
    }

    // 3. Create sibling Linux chapter list & Linux PDF paper (non-destructive)
    const linuxListEl = document.createElement("div");
    linuxListEl.id = "bs-linux-chapters";
    if (dsaListParent && dsaListParent.parentElement) {
      dsaListParent.parentElement.insertBefore(linuxListEl, dsaListParent.nextSibling);
    } else if (sidebarTitleEl && sidebarTitleEl.parentElement) {
      sidebarTitleEl.parentElement.appendChild(linuxListEl);
    }

    const linuxPaperEl = document.createElement("article");
    linuxPaperEl.id = "bs-linux-paper";
    if (dsaPaperEl && dsaPaperEl.parentElement) {
      dsaPaperEl.parentElement.insertBefore(linuxPaperEl, dsaPaperEl.nextSibling);
    }

    let currentTrack = "dsa";
    let currentLinuxIdx = 0;
    let lastDsaReaderTitle = readerTitleEl ? readerTitleEl.textContent : "Chapter 1 of 10";

    function renderLinuxSidebar() {
      linuxListEl.innerHTML = "";
      LINUX_CHAPTERS.forEach(function (ch, idx) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bs-lh-ch-item" + (idx === currentLinuxIdx ? " is-active" : "");
        const label = document.createElement("span");
        label.textContent = ch.short;
        const num = document.createElement("span");
        num.className = "bs-lh-ch-num";
        num.textContent = ch.num;
        btn.appendChild(label);
        btn.appendChild(num);
        btn.addEventListener("click", function () {
          openLinuxChapter(idx);
        });
        linuxListEl.appendChild(btn);
      });
    }

    function openLinuxChapter(idx) {
      currentLinuxIdx = Math.max(0, Math.min(LINUX_CHAPTERS.length - 1, idx));
      const ch = LINUX_CHAPTERS[currentLinuxIdx];
      if (readerTitleEl) {
        readerTitleEl.textContent = "Chapter " + (currentLinuxIdx + 1) + " of " + LINUX_CHAPTERS.length + " — " + ch.title;
      }
      renderLinuxSidebar();
      linuxPaperEl.innerHTML =
        '<div class="bs-lh-meta"><span>BLACKSTROKE LINUX HANDBOOK</span><span>CHAPTER ' +
        (currentLinuxIdx + 1) + " OF " + LINUX_CHAPTERS.length + "</span></div>" +
        "<h1>" + ch.title + "</h1>" +
        ch.html +
        '<div class="bs-lh-pager">' +
        '<button type="button" id="bs-lh-prev"' + (currentLinuxIdx === 0 ? " disabled" : "") + ">&larr; Previous Chapter</button>" +
        '<button type="button" id="bs-lh-next"' + (currentLinuxIdx === LINUX_CHAPTERS.length - 1 ? " disabled" : "") + ">Next Chapter &rarr;</button>" +
        "</div>";

      const prevBtn = document.getElementById("bs-lh-prev");
      const nextBtn = document.getElementById("bs-lh-next");
      if (prevBtn) prevBtn.addEventListener("click", function () { openLinuxChapter(currentLinuxIdx - 1); });
      if (nextBtn) nextBtn.addEventListener("click", function () { openLinuxChapter(currentLinuxIdx + 1); });

      if (linuxPaperEl.parentElement) linuxPaperEl.parentElement.scrollTop = 0;
    }

    var _bsAncSaved = [];
    function fixPaperAncestors(on) {
      if (on) {
        if (_bsAncSaved.length === 0) {
          var anc = linuxPaperEl.parentElement;
          for (var depth = 0; depth < 3 && anc && anc !== document.body; depth++) {
            var cs = getComputedStyle(anc);
            _bsAncSaved.push({
              el: anc,
              ai: anc.style.getPropertyValue("align-items"),
              aiP: anc.style.getPropertyPriority("align-items"),
              pb: anc.style.getPropertyValue("padding-bottom"),
              pbP: anc.style.getPropertyPriority("padding-bottom")
            });
            if (cs.display.indexOf("flex") !== -1 && cs.flexDirection.indexOf("row") === 0) {
              anc.style.setProperty("align-items", "flex-start", "important");
            } else if (cs.display.indexOf("grid") !== -1) {
              anc.style.setProperty("align-items", "start", "important");
            }
            if (cs.overflowY === "auto" || cs.overflowY === "scroll") {
              anc.style.setProperty("padding-bottom", "32px", "important");
              break;
            }
            anc = anc.parentElement;
          }
        }
      } else {
        _bsAncSaved.forEach(function (rec) {
          if (rec.ai) rec.el.style.setProperty("align-items", rec.ai, rec.aiP);
          else rec.el.style.removeProperty("align-items");
          if (rec.pb) rec.el.style.setProperty("padding-bottom", rec.pb, rec.pbP);
          else rec.el.style.removeProperty("padding-bottom");
        });
        _bsAncSaved = [];
      }
    }

    function setTrackUI(track) {
      if (track === "linux") {
        if (currentTrack === "dsa" && readerTitleEl) {
          lastDsaReaderTitle = readerTitleEl.textContent;
        }
        currentTrack = "linux";

        syncTabButtons("linux");

        if (sidebarTitleEl) sidebarTitleEl.textContent = "LINUX CHAPTERS (" + LINUX_CHAPTERS.length + ")";
        if (dsaListParent) dsaListParent.style.display = "none";
        dsaSiblings.forEach(function (s) { s.style.display = "none"; });
        linuxListEl.style.display = "flex";

        if (dsaPaperEl) dsaPaperEl.style.display = "none";
        linuxPaperEl.style.display = "block";
        fixPaperAncestors(true);

        openLinuxChapter(currentLinuxIdx);
        history.replaceState(null, "", "#linux");
      } else {
        currentTrack = "dsa";

        syncTabButtons("dsa");

        if (sidebarTitleEl) sidebarTitleEl.textContent = dsaSidebarTitle;
        if (dsaListParent) dsaListParent.style.display = "";
        dsaSiblings.forEach(function (s) { s.style.display = ""; });
        linuxListEl.style.display = "none";

        linuxPaperEl.style.display = "none";
        fixPaperAncestors(false);
        if (dsaPaperEl) dsaPaperEl.style.display = "";
        if (readerTitleEl) readerTitleEl.textContent = lastDsaReaderTitle;
        history.replaceState(null, "", "#dsa");
      }
    }

    linuxBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      setTrackUI("linux");
    }, true);

    dsaBtn.addEventListener("click", function (e) {
      if (currentTrack === "linux") {
        e.preventDefault();
        e.stopPropagation();
        setTrackUI("dsa");
      }
    }, true);

    if (printBtn) {
      printBtn.addEventListener("click", function (e) {
        if (currentTrack === "linux") {
          e.preventDefault();
          e.stopPropagation();
          printLinuxChapter(currentLinuxIdx);
        }
      }, true);
    }

    // Open Linux automatically if URL ends in #linux
    if (window.location.hash.toLowerCase() === "#linux") {
      setTrackUI("linux");
    } else {
      syncTabButtons("dsa");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(init, 0); });
  } else {
    setTimeout(init, 0);
  }
})();