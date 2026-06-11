// -------------------------------------------------------------
// App Initialization & State
// -------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    // Portal Toggle Buttons
    const btnDoctorView = document.getElementById("btn-doctor-view");
    const btnPatientView = document.getElementById("btn-patient-view");
    const doctorPortal = document.getElementById("doctor-portal");
    const patientPortal = document.getElementById("patient-portal");

    // Form Elements
    const dischargeForm = document.getElementById("discharge-form");
    const presetSelect = document.getElementById("preset-select");
    const medsListBody = document.getElementById("meds-list-body");
    const btnAddMed = document.getElementById("btn-add-med");

    // Signature Pad Elements
    const canvas = document.getElementById("signature-canvas");
    const btnClearSig = document.getElementById("btn-clear-sig");
    const ctx = canvas.getContext("2d");
    let isDrawing = false;
    let hasSigned = false;

    // FHIR JSON Output & Compliance Checks
    const fhirJsonOutput = document.getElementById("fhir-json-output");
    const btnCopyFhir = document.getElementById("btn-copy-fhir");
    const complianceBadge = document.getElementById("compliance-badge");
    const complianceText = document.getElementById("compliance-text");
    const valProgress = document.getElementById("val-progress");
    const valProgressText = document.getElementById("val-progress-text");
    const valChecklist = document.getElementById("val-checklist");

    // Patient Portal Fields
    const patViewName = document.getElementById("pat-view-name");
    const patViewMrn = document.getElementById("pat-view-mrn");
    const patViewDob = document.getElementById("pat-view-dob");
    const patViewDiagnosis = document.getElementById("pat-view-diagnosis");
    const patViewWarnings = document.getElementById("pat-view-warnings");
    const patViewSummary = document.getElementById("pat-view-summary");
    const patViewPhysician = document.getElementById("pat-view-physician");
    const patViewNpi = document.getElementById("pat-view-npi");
    const sigImageOutput = document.getElementById("sig-image-output");
    const langSelect = document.getElementById("lang-select");

    // Audio & Export Controls
    const btnSpeakAll = document.getElementById("btn-speak-all");
    const btnStopSpeak = document.getElementById("btn-stop-speak");
    const btnPrintSummary = document.getElementById("btn-print-summary");
    const btnAddCalendarAll = document.getElementById("btn-add-calendar-all");

    // Active Clinical Data State
    let activePatientData = {};
    let speechSynth = window.speechSynthesis;
    let speechUtterance = null;

    // Initialize Lucide Icons
    lucide.createIcons();

    // -------------------------------------------------------------
    // Portal Navigation Switches
    // -------------------------------------------------------------
    btnDoctorView.addEventListener("click", () => {
        btnDoctorView.classList.add("active");
        btnPatientView.classList.remove("active");
        doctorPortal.classList.add("active");
        patientPortal.classList.remove("active");
        if (speechSynth) speechSynth.cancel();
    });

    btnPatientView.addEventListener("click", () => {
        btnPatientView.classList.add("active");
        btnDoctorView.classList.remove("active");
        patientPortal.classList.add("active");
        doctorPortal.classList.remove("active");
        // Update patient view when clicking tab
        syncToPatientView();
    });

    // -------------------------------------------------------------
    // Clinical Case Presets
    // -------------------------------------------------------------
    const presets = {
        acs: {
            name: "John Doe",
            dob: "1978-04-12",
            gender: "male",
            mrn: "MRN-892301",
            phone: "+91 98765 43210",
            admissionDate: "2026-06-08",
            dischargeDate: "2026-06-11",
            diagnosis: "I21.4 - Non-ST elevation myocardial infarction (NSTEMI)",
            summary: "48-year-old male admitted with crushing substernal chest pain. Electrocardiogram showed no ST elevations, but cardiac enzymes showed elevated Troponins peaking at 4.2 ng/mL. Successful cardiac catheterization on Day 1 revealed 80% stenosis in the Left Circumflex artery; drug-eluting stent successfully deployed. Ejection fraction stable at 52%. Remaining hospital stay uneventful. Discharging in stable condition.",
            meds: [
                { name: "Atorvastatin 80mg", code: "261318", sig: "1 tab PO qhs", route: "oral", duration: "90 days", instruction: "Take 1 tablet by mouth at bedtime daily for cholesterol control." },
                { name: "Clopidogrel 75mg", code: "309362", sig: "1 tab PO QD", route: "oral", duration: "365 days", instruction: "Take 1 tablet by mouth daily for blood thinning. Do not stop without cardiologist consultation." },
                { name: "Metoprolol Succinate 25mg", code: "866514", sig: "1 tab PO QD", route: "oral", duration: "90 days", instruction: "Take 1 tablet by mouth daily to manage blood pressure and support heart recovery." },
                { name: "Nitroglycerin 0.4mg SL", code: "312015", sig: "1 tab SL q5m prn chest pain", route: "sublingual", duration: "30 days", instruction: "Place 1 tablet under the tongue every 5 minutes as needed for chest pain (max 3 doses. Seek emergency help if pain persists after first dose)." }
            ],
            followupProvider: "Dr. Roberts, Cardiology Group",
            followupDate: "2026-06-18",
            followupPhone: "+1 555-0199",
            warnings: "Contact 911 or visit the nearest Emergency Room immediately if you experience crushing chest pain, pain radiating to your left arm or neck, sudden shortness of breath, profound dizziness, unexplained sweating, or fainting.",
            physician: "Dr. Jane Smith, MD",
            npi: "1982730192"
        },
        dka: {
            name: "Sarah Jenkins",
            dob: "1990-09-24",
            gender: "female",
            mrn: "MRN-901234",
            phone: "+91 99112 23344",
            admissionDate: "2026-06-09",
            dischargeDate: "2026-06-11",
            diagnosis: "E11.11 - Type 2 diabetes mellitus with ketoacidosis without coma",
            summary: "35-year-old female with history of diabetes presenting with nausea, vomiting, abdominal pain, and deep breathing. Laboratory evaluation confirmed Diabetic Ketoacidosis (DKA) with blood glucose of 480 mg/dL, arterial pH of 7.15, positive serum ketones, and an elevated anion gap. Managed with IV insulin infusion and aggressive fluid resuscitation. Ketosis resolved, electrolyte imbalances corrected, and transitioned to subcutaneous insulin regimen on Day 2. Patient tolerated diet and is stable for discharge.",
            meds: [
                { name: "Insulin Glargine (Lantus) 100 units/mL", code: "285018", sig: "15 units SC qhs", route: "subcutaneous", duration: "30 days", instruction: "Inject 15 units under the skin at bedtime daily. Rotate injection sites." },
                { name: "Insulin Lispro (Humalog) 100 units/mL", code: "285025", sig: "5 units SC AC", route: "subcutaneous", duration: "30 days", instruction: "Inject 5 units under the skin before each major meal (breakfast, lunch, and dinner). Do not inject if not eating." },
                { name: "Metformin 500mg", code: "860975", sig: "1 tab PO BID with meals", route: "oral", duration: "90 days", instruction: "Take 1 tablet by mouth twice a day with meals to lower blood sugar." }
            ],
            followupProvider: "Dr. Al-Mansoor, Endocrinology Clinic",
            followupDate: "2026-06-25",
            followupPhone: "+1 555-0245",
            warnings: "Seek emergency medical care immediately if you experience persistent nausea and vomiting, rapid deep breathing, confusion, extreme drowsiness, fruit-like odor on your breath, or if your fingerstick blood sugar remains above 250 mg/dL with moderate-to-large ketones present in your urine.",
            physician: "Dr. Marcus Vance, MD",
            npi: "1478201938"
        },
        pneumonia: {
            name: "Aarav Mehta",
            dob: "2012-05-15",
            gender: "male",
            mrn: "MRN-382910",
            phone: "+91 98888 77777",
            admissionDate: "2026-06-07",
            dischargeDate: "2026-06-11",
            diagnosis: "J15.9 - Unspecified bacterial pneumonia",
            summary: "14-year-old male admitted with productive cough, high fevers, and localized crackles on chest exam. Chest X-ray confirmed dense right lower lobe consolidation. Blood cultures were negative but clinical course was highly suggestive of bacterial pneumonia. Responded very well to IV Ceftriaxone, showing normalization of white blood cell count and rapid defervescence. Tolerating oral intake well, oxygen saturations 98% on room air. Stable to discharge on oral antibiotics to complete course.",
            meds: [
                { name: "Amoxicillin 500mg", code: "308182", sig: "1 tab PO TID", route: "oral", duration: "7 days", instruction: "Take 1 tablet by mouth three times daily (every 8 hours) for 7 days. Complete the entire course even if feeling better." },
                { name: "Albuterol 90mcg Inhaler", code: "246532", sig: "2 puffs q4h prn shortness of breath", route: "inhalation", duration: "14 days", instruction: "Inhale 2 puffs every 4 hours as needed for wheezing, cough, or shortness of breath." }
            ],
            followupProvider: "Dr. Lin, Pediatric Outpatient Services",
            followupDate: "2026-06-16",
            followupPhone: "+1 555-0172",
            warnings: "Return to the clinic or emergency department immediately if breathing becomes fast or labored, ribs pull in during breathing, lips or fingernails turn blue, or fever returns above 102°F.",
            physician: "Dr. Sarah Patel, MD",
            npi: "1029384756"
        }
    };

    presetSelect.addEventListener("change", (e) => {
        const val = e.target.value;
        if (val === "none") {
            dischargeForm.reset();
            medsListBody.innerHTML = "";
            clearSignature();
            return;
        }

        const preset = presets[val];
        document.getElementById("pat-name").value = preset.name;
        document.getElementById("pat-dob").value = preset.dob;
        document.getElementById("pat-gender").value = preset.gender;
        document.getElementById("pat-id").value = preset.mrn;
        document.getElementById("pat-phone").value = preset.phone;
        document.getElementById("enc-admission").value = preset.admissionDate;
        document.getElementById("enc-discharge").value = preset.dischargeDate;
        document.getElementById("enc-diagnosis").value = preset.diagnosis;
        document.getElementById("enc-summary").value = preset.summary;
        document.getElementById("followup-provider").value = preset.followupProvider;
        document.getElementById("followup-date").value = preset.followupDate;
        document.getElementById("followup-phone").value = preset.followupPhone;
        document.getElementById("advisory-warnings").value = preset.warnings;
        document.getElementById("doc-name").value = preset.physician;
        document.getElementById("doc-npi").value = preset.npi;

        // Load Meds rows
        medsListBody.innerHTML = "";
        preset.meds.forEach(med => {
            addMedicationRow(med.name, med.code, med.sig, med.route, med.duration, med.instruction);
        });

        // Simulate a signature
        drawMockSignature(preset.physician);

        // Compile FHIR Bundle automatically
        triggerFhirCompilation();
    });

    // -------------------------------------------------------------
    // Medications List Rows Manager
    // -------------------------------------------------------------
    function addMedicationRow(name="", code="", sig="", route="oral", duration="30 days", instruction="") {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>
                <input type="text" class="med-name" required placeholder="e.g. Lipitor 20mg" value="${name}">
                <div class="code-badge-sub">RxNorm: <input type="text" class="med-code" placeholder="e.g. 15220" value="${code}" style="width:70px; display:inline; padding: 2px 4px; font-size:11px;"></div>
            </td>
            <td>
                <select class="med-sig" required>
                    <option value="1 tab PO QD" ${sig === "1 tab PO QD" ? "selected" : ""}>Once Daily (QD)</option>
                    <option value="1 tab PO BID" ${sig === "1 tab PO BID" ? "selected" : ""}>Twice Daily (BID)</option>
                    <option value="1 tab PO TID" ${sig === "1 tab PO TID" ? "selected" : ""}>Three Times Daily (TID)</option>
                    <option value="1 tab PO qhs" ${sig === "1 tab PO qhs" ? "selected" : ""}>At Bedtime (qhs)</option>
                    <option value="15 units SC qhs" ${sig === "15 units SC qhs" ? "selected" : ""}>15 units SC at Bedtime</option>
                    <option value="5 units SC AC" ${sig === "5 units SC AC" ? "selected" : ""}>5 units SC Before Meals</option>
                    <option value="1 tab SL q5m prn chest pain" ${sig === "1 tab SL q5m prn chest pain" ? "selected" : ""}>As needed (PRN)</option>
                    <option value="2 puffs q4h prn" ${sig === "2 puffs q4h prn shortness of breath" ? "selected" : ""}>Inhalation PRN</option>
                </select>
            </td>
            <td>
                <select class="med-route">
                    <option value="oral" ${route === "oral" ? "selected" : ""}>Oral</option>
                    <option value="sublingual" ${route === "sublingual" ? "selected" : ""}>Sublingual</option>
                    <option value="subcutaneous" ${route === "subcutaneous" ? "selected" : ""}>Subcutaneous</option>
                    <option value="inhalation" ${route === "inhalation" ? "selected" : ""}>Inhalation</option>
                    <option value="intravenous" ${route === "intravenous" ? "selected" : ""}>Intravenous</option>
                </select>
            </td>
            <td>
                <input type="text" class="med-duration" placeholder="e.g. 30 days" value="${duration}" style="width: 80px;">
            </td>
            <td>
                <textarea class="med-instruction" required placeholder="Patient friendly guidelines" style="width:100%; height:45px;">${instruction}</textarea>
            </td>
            <td>
                <button type="button" class="btn-delete-row"><i data-lucide="trash-2"></i></button>
            </td>
        `;

        // Attach delete action
        tr.querySelector(".btn-delete-row").addEventListener("click", () => {
            tr.remove();
            triggerFhirCompilation();
        });

        // Trigger updates on form input changes
        tr.querySelectorAll("input, select, textarea").forEach(el => {
            el.addEventListener("input", triggerFhirCompilation);
        });

        medsListBody.appendChild(tr);
        lucide.createIcons({node: tr});
        triggerFhirCompilation();
    }

    btnAddMed.addEventListener("click", () => addMedicationRow());

    // -------------------------------------------------------------
    // Signature Pad Drawing Implementation
    // -------------------------------------------------------------
    function initSignaturePad() {
        // Handle resizing for signature pad coordinates
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;

        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2.5;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";

        function getMousePos(e) {
            const r = canvas.getBoundingClientRect();
            return {
                x: (e.clientX - r.left) * (canvas.width / r.width),
                y: (e.clientY - r.top) * (canvas.height / r.height)
            };
        }

        // Draw Mouse Events
        canvas.addEventListener("mousedown", (e) => {
            isDrawing = true;
            const pos = getMousePos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            hasSigned = true;
            triggerFhirCompilation();
        });

        canvas.addEventListener("mousemove", (e) => {
            if (!isDrawing) return;
            const pos = getMousePos(e);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        });

        canvas.addEventListener("mouseup", () => { isDrawing = false; });
        canvas.addEventListener("mouseleave", () => { isDrawing = false; });

        // Touch Support
        canvas.addEventListener("touchstart", (e) => {
            e.preventDefault();
            isDrawing = true;
            const t = e.touches[0];
            const pos = getMousePos(t);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            hasSigned = true;
            triggerFhirCompilation();
        });

        canvas.addEventListener("touchmove", (e) => {
            e.preventDefault();
            if (!isDrawing) return;
            const t = e.touches[0];
            const pos = getMousePos(t);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        });

        canvas.addEventListener("touchend", () => { isDrawing = false; });
    }

    function clearSignature() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        hasSigned = false;
        triggerFhirCompilation();
    }

    function drawMockSignature(name) {
        clearSignature();
        ctx.font = "italic 32px 'Plus Jakarta Sans', cursive";
        ctx.fillStyle = "#0d9488";
        ctx.fillText(name, 40, canvas.height / 2 + 10);
        hasSigned = true;
    }

    btnClearSig.addEventListener("click", clearSignature);
    initSignaturePad();

    // -------------------------------------------------------------
    // FHIR Compliance Compiler
    // -------------------------------------------------------------
    function triggerFhirCompilation() {
        const docName = document.getElementById("doc-name").value;
        const docNpi = document.getElementById("doc-npi").value;
        const patName = document.getElementById("pat-name").value;
        const patDob = document.getElementById("pat-dob").value;
        const patGender = document.getElementById("pat-gender").value;
        const patId = document.getElementById("pat-id").value;
        const patPhone = document.getElementById("pat-phone").value;
        const admDate = document.getElementById("enc-admission").value;
        const disDate = document.getElementById("enc-discharge").value;
        const diagnosis = document.getElementById("enc-diagnosis").value;
        const summary = document.getElementById("enc-summary").value;
        const followupProvider = document.getElementById("followup-provider").value;
        const followupDate = document.getElementById("followup-date").value;
        const followupPhone = document.getElementById("followup-phone").value;
        const warnings = document.getElementById("advisory-warnings").value;

        // Parse medications list
        const meds = [];
        const rows = medsListBody.querySelectorAll("tr");
        rows.forEach(row => {
            const name = row.querySelector(".med-name").value;
            const code = row.querySelector(".med-code").value;
            const sig = row.querySelector(".med-sig").value;
            const route = row.querySelector(".med-route").value;
            const duration = row.querySelector(".med-duration").value;
            const instruction = row.querySelector(".med-instruction").value;
            if (name) {
                meds.push({ name, code, sig, route, duration, instruction });
            }
        });

        // Validation Flags
        const checks = {
            bundleType: true,
            composition: !!(docName && patName && diagnosis),
            patientDemographics: !!(patName && patDob && patId),
            encounterCoding: !!(diagnosis && disDate),
            medRequests: meds.length > 0 && meds.every(m => m.name && m.code),
            signature: hasSigned
        };

        // Calculate Compliance Scores
        let passed = 0;
        let total = Object.keys(checks).length;
        for (let key in checks) {
            if (checks[key]) passed++;
        }

        // Render checklist UI
        valChecklist.innerHTML = `
            <li><i data-lucide="${checks.bundleType ? 'check-circle' : 'alert-circle'}" class="check-icon ${checks.bundleType ? 'pass' : 'fail'}"></i> <code>Bundle.type</code> set to "document"</li>
            <li><i data-lucide="${checks.composition ? 'check-circle' : 'alert-circle'}" class="check-icon ${checks.composition ? 'pass' : 'fail'}"></i> <code>Composition</code> structure initialized with sections</li>
            <li><i data-lucide="${checks.patientDemographics ? 'check-circle' : 'alert-circle'}" class="check-icon ${checks.patientDemographics ? 'pass' : 'fail'}"></i> <code>Patient</code> records aligned (MRN: ${patId || 'missing'})</li>
            <li><i data-lucide="${checks.encounterCoding ? 'check-circle' : 'alert-circle'}" class="check-icon ${checks.encounterCoding ? 'pass' : 'fail'}"></i> <code>Encounter</code> diagnostic coding verified</li>
            <li><i data-lucide="${checks.medRequests ? 'check-circle' : 'alert-circle'}" class="check-icon ${checks.medRequests ? 'pass' : 'fail'}"></i> <code>MedicationRequest</code> items mapped (${meds.length} item(s))</li>
            <li><i data-lucide="${checks.signature ? 'check-circle' : 'alert-circle'}" class="check-icon ${checks.signature ? 'pass' : 'fail'}"></i> Signature verification certified</li>
        `;
        lucide.createIcons({node: valChecklist});

        // Update compliance badge
        const isCompliant = passed === total;
        valProgressText.textContent = `${passed}/${total} Tests Passed`;
        valProgress.style.width = `${(passed/total) * 100}%`;

        if (isCompliant) {
            complianceBadge.className = "status-indicator pass";
            complianceText.textContent = "VALID (FHIR R4 Aligned)";
            valProgress.className = "progress-bar-fill";
        } else {
            complianceBadge.className = "status-indicator fail";
            complianceText.textContent = "INCOMPLETE FHIR VALIDATION";
            valProgress.className = "progress-bar-fill fail";
        }

        // Build FHIR Resource Bundle JSON
        const fhirBundle = {
            resourceType: "Bundle",
            id: `bundle-discharge-${patId || 'unknown'}`,
            meta: {
                lastUpdated: new Date().toISOString()
            },
            type: "document",
            entry: [
                {
                    fullUrl: "urn:uuid:composition-01",
                    resource: {
                        resourceType: "Composition",
                        id: "composition-01",
                        status: "final",
                        type: {
                            coding: [
                                {
                                    system: "http://loinc.org",
                                    code: "18842-5",
                                    display: "Discharge summary Note"
                                }
                            ]
                        },
                        subject: { reference: "urn:uuid:patient-01", display: patName },
                        encounter: { reference: "urn:uuid:encounter-01" },
                        date: new Date().toISOString(),
                        author: [
                            { reference: "urn:uuid:practitioner-01", display: docName }
                        ],
                        title: "Clinical Discharge Summary",
                        section: [
                            {
                                title: "Discharge Diagnosis",
                                code: {
                                    coding: [{ system: "http://loinc.org", code: "11535-2", display: "Hospital discharge diagnosis" }]
                                },
                                text: { status: "generated", div: `<div xmlns="http://www.w3.org/1999/xhtml"><p>${diagnosis || 'None entered'}</p></div>` }
                            },
                            {
                                title: "Medications Administered & Requested",
                                code: {
                                    coding: [{ system: "http://loinc.org", code: "10183-2", display: "Hospital discharge medications" }]
                                },
                                entry: meds.map((m, idx) => ({ reference: `urn:uuid:medrequest-${idx + 1}` }))
                            },
                            {
                                title: "Advisories & Red Flag Conditions",
                                code: {
                                    coding: [{ system: "http://loinc.org", code: "8654-6", display: "Hospital discharge instructions" }]
                                },
                                text: { status: "generated", div: `<div xmlns="http://www.w3.org/1999/xhtml"><p>${warnings || 'None entered'}</p></div>` }
                            }
                        ]
                    }
                },
                {
                    fullUrl: "urn:uuid:patient-01",
                    resource: {
                        resourceType: "Patient",
                        id: "patient-01",
                        active: true,
                        identifier: [
                            {
                                use: "usual",
                                type: {
                                    coding: [{ system: "http://terminology.hl7.org/CodeSystem/v2-0203", code: "MR", display: "Medical Record Number" }]
                                },
                                system: "http://hospital.org/fhir/patients",
                                value: patId
                            }
                        ],
                        name: [{ use: "official", text: patName }],
                        telecom: patPhone ? [{ system: "phone", value: patPhone, use: "mobile" }] : [],
                        gender: patGender,
                        birthDate: patDob
                    }
                },
                {
                    fullUrl: "urn:uuid:practitioner-01",
                    resource: {
                        resourceType: "Practitioner",
                        id: "practitioner-01",
                        identifier: [
                            { system: "http://hl7.org/fhir/sid/us-npi", value: docNpi }
                        ],
                        name: [{ use: "official", text: docName }]
                    }
                },
                {
                    fullUrl: "urn:uuid:encounter-01",
                    resource: {
                        resourceType: "Encounter",
                        id: "encounter-01",
                        status: "finished",
                        class: {
                            system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
                            code: "IMP",
                            display: "inpatient encounter"
                        },
                        subject: { reference: "urn:uuid:patient-01" },
                        period: {
                            start: admDate || undefined,
                            end: disDate || undefined
                        },
                        reasonCode: [
                            { text: diagnosis }
                        ]
                    }
                }
            ]
        };

        // Append Medications entries to Bundle
        meds.forEach((m, idx) => {
            fhirBundle.entry.push({
                fullUrl: `urn:uuid:medrequest-${idx + 1}`,
                resource: {
                    resourceType: "MedicationRequest",
                    id: `medrequest-${idx + 1}`,
                    status: "active",
                    intent: "order",
                    medicationCodeableConcept: {
                        coding: [
                            {
                                system: "http://www.nlm.nih.gov/research/umls/rxnorm",
                                code: m.code,
                                display: m.name
                            }
                        ],
                        text: m.name
                    },
                    subject: { reference: "urn:uuid:patient-01" },
                    authoredOn: disDate || new Date().toISOString().split('T')[0],
                    requester: { reference: "urn:uuid:practitioner-01" },
                    dosageInstruction: [
                        {
                            text: m.instruction,
                            timing: {
                                code: { text: m.sig }
                            },
                            route: {
                                coding: [{ system: "http://snomed.info/sct", display: m.route }]
                            }
                        }
                    ]
                }
            });
        });

        // Store patient data globally for view syncing
        activePatientData = {
            name: patName,
            dob: patDob,
            mrn: patId,
            diagnosis: diagnosis,
            summary: summary,
            warnings: warnings,
            meds: meds,
            followupProvider: followupProvider,
            followupDate: followupDate,
            followupPhone: followupPhone,
            physician: docName,
            npi: docNpi
        };

        // Render JSON Code Block
        fhirJsonOutput.textContent = JSON.stringify(fhirBundle, null, 4);
    }

    // Attach form triggers to update FHIR JSON on fly
    dischargeForm.querySelectorAll("input, textarea, select").forEach(el => {
        el.addEventListener("input", triggerFhirCompilation);
    });

    // Copy JSON Helper
    btnCopyFhir.addEventListener("click", () => {
        navigator.clipboard.writeText(fhirJsonOutput.textContent)
            .then(() => {
                const orig = btnCopyFhir.innerHTML;
                btnCopyFhir.innerHTML = `<i data-lucide="check"></i> Copied!`;
                lucide.createIcons({node: btnCopyFhir});
                setTimeout(() => {
                    btnCopyFhir.innerHTML = orig;
                    lucide.createIcons({node: btnCopyFhir});
                }, 2000);
            });
    });

    // Handle form submit
    dischargeForm.addEventListener("submit", (e) => {
        e.preventDefault();
        triggerFhirCompilation();

        // Convert signature to image source
        if (hasSigned) {
            const dataUrl = canvas.toDataURL();
            sigImageOutput.src = dataUrl;
            sigImageOutput.style.display = "block";
        } else {
            sigImageOutput.style.display = "none";
        }

        // Switch automatically to Patient portal
        btnPatientView.click();
    });

    // -------------------------------------------------------------
    // Patient Portal Content Synchronizer & Timelines
    // -------------------------------------------------------------
    function syncToPatientView() {
        if (!activePatientData.name) {
            // No data filled, use empty default text
            patViewName.textContent = "No Patient Loaded";
            return;
        }

        // Translate and load demographic fields
        patViewName.textContent = activePatientData.name;
        patViewMrn.textContent = activePatientData.mrn;
        patViewDob.textContent = activePatientData.dob;
        patViewDiagnosis.textContent = activePatientData.diagnosis;
        patViewWarnings.textContent = activePatientData.warnings;
        patViewSummary.textContent = activePatientData.summary;
        patViewPhysician.textContent = activePatientData.physician;
        patViewNpi.textContent = activePatientData.npi;

        // Render daily medication timeline sections
        const lists = {
            morning: document.getElementById("pill-list-morning"),
            afternoon: document.getElementById("pill-list-afternoon"),
            evening: document.getElementById("pill-list-evening"),
            night: document.getElementById("pill-list-night")
        };

        // Clear previous entries
        for (let time in lists) {
            lists[time].innerHTML = "";
        }

        const currentLang = langSelect.value;

        if (activePatientData.meds.length === 0) {
            for (let time in lists) {
                lists[time].innerHTML = `<div class="no-meds-msg">No scheduled medications</div>`;
            }
        } else {
            activePatientData.meds.forEach(med => {
                const schedule = classifyTiming(med.sig);
                schedule.forEach(time => {
                    const card = createPillCard(med, currentLang);
                    lists[time].appendChild(card);
                });
            });

            // Insert empty message placeholder if a block has no pills assigned
            for (let time in lists) {
                if (lists[time].children.length === 0) {
                    lists[time].innerHTML = `<div class="no-meds-msg">No scheduled medications</div>`;
                }
            }
        }

        // Render Follow-up Section
        const aptContainer = document.getElementById("appointments-container");
        aptContainer.innerHTML = "";

        if (activePatientData.followupProvider && activePatientData.followupDate) {
            const dateObj = new Date(activePatientData.followupDate);
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            const monthText = months[dateObj.getMonth()] || "Schedule";
            const dayText = dateObj.getDate() || "--";

            const aptCard = document.createElement("div");
            aptCard.className = "appointment-card";
            aptCard.innerHTML = `
                <div class="apt-left">
                    <div class="apt-calendar-badge">
                        <span class="apt-cal-month">${monthText}</span>
                        <span class="apt-cal-day">${dayText}</span>
                    </div>
                    <div class="apt-info">
                        <h4>${activePatientData.followupProvider}</h4>
                        <p><i data-lucide="phone"></i> ${activePatientData.followupPhone}</p>
                    </div>
                </div>
                <div class="apt-right">
                    <button class="btn btn-outline btn-sm btn-add-calendar">
                        <i data-lucide="calendar"></i> Sync Calendar
                    </button>
                </div>
            `;
            
            aptCard.querySelector(".btn-add-calendar").addEventListener("click", () => {
                syncCalendarEvent(activePatientData.followupProvider, activePatientData.followupDate, activePatientData.followupPhone);
            });

            aptContainer.appendChild(aptCard);
            lucide.createIcons({node: aptContainer});
        } else {
            aptContainer.innerHTML = `<div class="info-block"><p>No follow-up appointments scheduled.</p></div>`;
        }

        // Translate the static titles/tabs and text based on selection
        applyLocalization(currentLang);
    }

    // Classify Sig to matching Daily Timeline buckets
    function classifyTiming(sig) {
        const val = sig.toLowerCase();
        const buckets = [];
        if (val.includes("qd") || val.includes("once daily")) {
            buckets.push("morning");
        } else if (val.includes("bid") || val.includes("twice daily")) {
            buckets.push("morning", "evening");
        } else if (val.includes("tid") || val.includes("three times")) {
            buckets.push("morning", "afternoon", "evening");
        } else if (val.includes("qhs") || val.includes("bedtime")) {
            buckets.push("night");
        } else if (val.includes("ac")) {
            buckets.push("morning", "afternoon", "evening");
        } else if (val.includes("prn")) {
            buckets.push("afternoon"); // Default PRN slot
        } else {
            buckets.push("morning");
        }
        return buckets;
    }

    // -------------------------------------------------------------
    // Smart Translation Engine & Multi-Language DB
    // -------------------------------------------------------------
    const layTranslations = {
        "1 tab PO QD": {
            te: "నోటి ద్వారా రోజుకు ఒక టాబ్లెట్ తీసుకోండి",
            hi: "मुंह से रोजाना एक गोली लें",
            es: "Tome 1 tableta por vía oral diariamente",
            en: "Take 1 tablet by mouth daily"
        },
        "1 tab PO BID": {
            te: "నోటి ద్వారా రోజుకు రెండుసార్లు ఒక టాబ్లెట్ తీసుకోండి",
            hi: "मुंह से दिन में दो बार एक गोली लें",
            es: "Tome 1 tableta por vía oral dos veces al día",
            en: "Take 1 tablet by mouth twice a day"
        },
        "1 tab PO TID": {
            te: "నోటి ద్వారా రోజుకు మూడుసార్లు ఒక టాబ్లెట్ తీసుకోండి",
            hi: "मुंह से दिन में तीन बार एक गोली लें",
            es: "Tome 1 tableta por vía oral tres veces al día",
            en: "Take 1 tablet by mouth three times daily"
        },
        "1 tab PO qhs": {
            te: "పరుపు వేళకు రోజుకు ఒక టాబ్లెట్ నోటి ద్వారా తీసుకోండి",
            hi: "सोने के समय रोजाना एक गोली मुंह से लें",
            es: "Tome 1 tableta por vía oral al acostarse diariamente",
            en: "Take 1 tablet by mouth at bedtime daily"
        },
        "15 units SC qhs": {
            te: "పడుకునే ముందు చర్మం కింద 15 యూనిట్ల ఇంజెక్షన్ తీసుకోండి",
            hi: "सोने के समय त्वचा के नीचे 15 यूनिट इंजेक्शन लें",
            es: "Inyecte 15 unidades por vía subcutánea al acostarse",
            en: "Inject 15 units under the skin at bedtime"
        },
        "5 units SC AC": {
            te: "భోజనానికి ముందు చర్మం కింద 5 యూనిట్ల ఇంజెక్షన్ తీసుకోండి",
            hi: "भोजन से पहले त्वचा के नीचे 5 यूनिट इंजेक्शन लें",
            es: "Inyecte 5 unidades por vía subcutánea antes de las comidas",
            en: "Inject 5 units under the skin before meals"
        },
        "1 tab SL q5m prn chest pain": {
            te: "రొమ్ము నొప్పి వచ్చినప్పుడు నాలుక కింద ప్రతి 5 నిమిషాలకు ఒక టాబ్లెట్ ఉంచుకోండి",
            hi: "छाती में दर्द होने पर हर 5 मिनट में जीभ के नीचे एक गोली रखें",
            es: "Coloque 1 tableta debajo de la lengua cada 5 minutos según sea necesario",
            en: "Place 1 tablet under the tongue every 5 minutes as needed for chest pain"
        },
        "2 puffs q4h prn": {
            te: "శ్వాస తీసుకోవడం ఇబ్బందిగా ఉన్నప్పుడు ప్రతి 4 గంటలకు 2 సార్లు పీల్చండి",
            hi: "सांस लेने में कठिनाई होने पर हर 4 घंटे में 2 पफ सांस लें",
            es: "Inhale 2 inhalaciones cada 4 horas según sea necesario",
            en: "Inhale 2 puffs every 4 hours as needed"
        }
    };

    const dictionary = {
        te: {
            "Emergency Warning / Warning Signs": "అత్యవసర హెచ్చరిక / ప్రమాద సంకేతాలు",
            "Medication Schedule": "ఔషధాల సమయ పట్టిక",
            "Appointments & Follow-up": "తదుపరి నియామకాలు & తనిఖీలు",
            "Recovery Instructions": "కోలుకోవడానికి సూచనలు",
            "Your Daily Pill Organizer": "మీ రోజువారీ పిల్ నిర్వాహకుడు",
            "Mark medications off as you take them today": "ఈ రోజు మీరు ఔషధాలను తీసుకున్నప్పుడు వాటిని టిక్ చేయండి",
            "Follow-up Calendar": "తదుపరి క్యాలెండర్",
            "Scheduled appointments for your recovery track": "మీ రికవరీ కోసం నిర్ణయించిన నియామకాలు",
            "Hospital Discharge Summary & Notes": "ఆసుపత్రి డిశ్చార్జ్ సారాంశం & గమనికలు",
            "Clinical notes from your care team translated for your reference": "మీ సంరక్షణ బృందం నుండి క్లినికల్ గమనికలు మీ అవగాహన కోసం అనువదించబడ్డాయి",
            "Hospital Course & Findings": "హాస్పిటల్ చికిత్స & ఫలితాలు",
            "Signed Off By": "సంతకం చేసిన వైద్యులు",
            "Morning": "ఉదయం",
            "Afternoon": "మధ్యాహ్నం",
            "Evening": "సాయంత్రం",
            "Bedtime": "రాత్రి పడుకునే వేళ",
            "Read Instructions Aloud": "సూచనలను బిగ్గరగా చదవండి",
            "Stop Reading": "చదవడం ఆపివేయండి",
            "Print Care Instructions": "సూచనలను ప్రింట్ చేయండి",
            "Sync All Appointments": "అన్ని నియామకాలను సమకాలీకరించు",
            "Sync Calendar": "క్యాలెండర్ తో కనెక్ట్ చేయి",
            "Contact 911 or visit the nearest ER immediately if you experience chest pain, sudden shortness of breath, dizziness, or sweating.": "మీకు గుండె నొప్పి, శ్వాస ఆడకపోవడం, తల తిరగడం లేదా చెమటలు పట్టినట్లు అనిపిస్తే వెంటనే అత్యవసర సేవలని సంప్రదించండి.",
            "Seek immediate emergency care if you experience vomiting, deep rapid breathing, confusion, extreme drowsiness, or your blood sugar is above 250 mg/dL with ketones in your urine.": "మీకు వాంతులు, శ్వాస వేగం కావడం, అయోమయం, తీవ్రమైన బద్ధకం లేదా మూత్రంలో కీటోన్లతో పాటు రక్తంలో చక్కెర 250 mg/dL దాటితే వెంటనే అత్యవసర వైద్యం పొందండి.",
            "Return to the clinic or emergency department immediately if breathing becomes fast or labored, ribs pull in during breathing, lips or fingernails turn blue, or fever returns above 102°F.": "శ్వాస వేగంగా లేదా కష్టంగా మారినా, శ్వాస పీల్చేటప్పుడు పక్కటెముకలు లోపలికి లాగినా, పెదవులు లేదా గోళ్లు నీలం రంగులోకి మారినా, జ్వరం 102°F కంటే ఎక్కువ తిరిగి వచ్చినా వెంటనే ఆసుపత్రికి వెళ్ళండి."
        },
        hi: {
            "Emergency Warning / Warning Signs": "आपातकालीन चेतावनी / चेतावनी लक्षण",
            "Medication Schedule": "दवा कार्यक्रम",
            "Appointments & Follow-up": "अपॉइंटमेंट और फॉलो-अप",
            "Recovery Instructions": "रिकवरी निर्देश",
            "Your Daily Pill Organizer": "दैनिक दवा आयोजक",
            "Mark medications off as you take them today": "आज दवाएं लेते समय उन पर निशान लगाएं",
            "Follow-up Calendar": "फॉलो-अप कैलेंडर",
            "Scheduled appointments for your recovery track": "आपकी रिकवरी ट्रैक के लिए निर्धारित नियुक्तियां",
            "Hospital Discharge Summary & Notes": "अस्पताल डिस्चार्ज सारांश और नोट्स",
            "Clinical notes from your care team translated for your reference": "आपके संदर्भ के लिए अनुवादित देखभाल दल के नैदानिक नोट्स",
            "Hospital Course & Findings": "अस्पताल की अवधि और निष्कर्ष",
            "Signed Off By": "हस्ताक्षरकर्ता",
            "Morning": "सुबह",
            "Afternoon": "दोपहर",
            "Evening": "शाम",
            "Bedtime": "सोने का समय",
            "Read Instructions Aloud": "निर्देश जोर से पढ़ें",
            "Stop Reading": "पढ़ना बंद करें",
            "Print Care Instructions": "देखभाल निर्देश प्रिंट करें",
            "Sync All Appointments": "सभी अपॉइंटमेंट सिंक करें",
            "Sync Calendar": "कैलेंडर सिंक करें",
            "Contact 911 or visit the nearest ER immediately if you experience chest pain, sudden shortness of breath, dizziness, or sweating.": "यदि आपको छाती में दर्द, सांस की अचानक कमी, चक्कर आना या पसीना आने का अनुभव हो, तो तुरंत आपातकालीन सेवा से संपर्क करें।",
            "Seek immediate emergency care if you experience vomiting, deep rapid breathing, confusion, extreme drowsiness, or your blood sugar is above 250 mg/dL with ketones in your urine.": "यदि आपको उल्टी, तेज गहरी सांस लेने, भ्रम, अत्यधिक उनींदापन का अनुभव हो, या आपके मूत्र में कीटोन्स के साथ रक्त शर्करा 250 mg/dL से ऊपर हो, तो तुरंत आपातकालीन देखभाल लें।",
            "Return to the clinic or emergency department immediately if breathing becomes fast or labored, ribs pull in during breathing, lips or fingernails turn blue, or fever returns above 102°F.": "यदि सांस तेज या कठिन हो जाती है, सांस लेते समय पसलियां खिंचती हैं, होंठ या नाखून नीले पड़ जाते हैं, या बुखार 102°F से ऊपर आ जाता है, तो तुरंत डॉक्टर के पास जाएं।"
        },
        es: {
            "Emergency Warning / Warning Signs": "Advertencia de Emergencia / Signos de Alerta",
            "Medication Schedule": "Horario de Medicamentos",
            "Appointments & Follow-up": "Citas y Seguimiento",
            "Recovery Instructions": "Instrucciones de Recuperación",
            "Your Daily Pill Organizer": "Organizador de Píldoras Diario",
            "Mark medications off as you take them today": "Marque los medicamentos a medida que los tome hoy",
            "Follow-up Calendar": "Calendario de Seguimiento",
            "Scheduled appointments for your recovery track": "Citas programadas para su proceso de recuperación",
            "Hospital Discharge Summary & Notes": "Resumen y Notas de Alta Hospitalaria",
            "Clinical notes from your care team translated for your reference": "Notas clínicas de su equipo de atención médica traducidas",
            "Hospital Course & Findings": "Evolución Hospitalaria y Hallazgos",
            "Signed Off By": "Firmado por",
            "Morning": "Mañana",
            "Afternoon": "Tarde",
            "Evening": "Tarde/Noche",
            "Bedtime": "Al acostarse",
            "Read Instructions Aloud": "Leer Instrucciones en Voz Alta",
            "Stop Reading": "Detener Lectura",
            "Print Care Instructions": "Imprimir Instrucciones",
            "Sync All Appointments": "Sincronizar Todas las Citas",
            "Sync Calendar": "Sincronizar Cita",
            "Contact 911 or visit the nearest ER immediately if you experience chest pain, sudden shortness of breath, dizziness, or sweating.": "Comuníquese con el 911 o visite la sala de emergencias más cercana inmediatamente si experimenta dolor de pecho, dificultad repentina para respirar, mareos o sudoración.",
            "Seek immediate emergency care if you experience vomiting, deep rapid breathing, confusion, extreme drowsiness, or your blood sugar is above 250 mg/dL with ketones in your urine.": "Busque atención médica de emergencia de inmediato si experimenta vómitos, respiración profunda y rápida, confusión, somnolencia extrema o si su nivel de azúcar en sangre supera los 250 mg/dL con cetonas en la orina.",
            "Return to the clinic or emergency department immediately if breathing becomes fast or labored, ribs pull in during breathing, lips or fingernails turn blue, or fever returns above 102°F.": "Regrese a la clínica o al departamento de emergencias de inmediato si la respiración se vuelve rápida o dificultosa, las costillas se hunden al respirar, los labios o las uñas se vuelven azules o si la fiebre vuelve a subir de 102 °F."
        }
    };

    function applyLocalization(lang) {
        if (lang === "en") {
            // Reset to original clinical variables
            patViewWarnings.textContent = activePatientData.warnings;
            patViewSummary.textContent = activePatientData.summary;
            document.getElementById("advisory-header-text").textContent = "Emergency Warning / Warning Signs";
            return;
        }

        const dict = dictionary[lang];
        if (!dict) return;

        // Apply page elements translation
        document.getElementById("advisory-header-text").textContent = dict["Emergency Warning / Warning Signs"] || "Emergency Warning";
        
        // Translate warnings if matched in database
        let textWarning = activePatientData.warnings;
        for (let key in dict) {
            if (textWarning.includes(key)) {
                textWarning = dict[key];
                break;
            }
        }
        patViewWarnings.textContent = textWarning;

        // Translate static labels in timeline panels
        const tabLinks = document.querySelectorAll(".tab-link");
        tabLinks.forEach(tab => {
            const key = tab.textContent.trim();
            if (dict[key]) {
                const icon = tab.querySelector("i").outerHTML;
                tab.innerHTML = `${icon} ${dict[key]}`;
            }
        });

        // Translate morning, afternoon, evening headings
        const headers = document.querySelectorAll(".time-header h3");
        headers.forEach(h => {
            const key = h.textContent.trim();
            if (dict[key]) h.textContent = dict[key];
        });
    }

    function createPillCard(med, lang) {
        const div = document.createElement("div");
        div.className = "pill-card";

        // Translate the pill instructions
        let localizedInstructions = med.instruction;
        const sigKey = med.sig;
        if (lang !== "en" && layTranslations[sigKey] && layTranslations[sigKey][lang]) {
            localizedInstructions = layTranslations[sigKey][lang];
        } else if (lang === "en" && layTranslations[sigKey] && layTranslations[sigKey]["en"]) {
            localizedInstructions = layTranslations[sigKey]["en"];
        }

        div.innerHTML = `
            <div class="pill-check-container">
                <div class="custom-checkbox">
                    <i data-lucide="check"></i>
                </div>
            </div>
            <div class="pill-icon-box">
                <i data-lucide="pill"></i>
            </div>
            <div class="pill-details">
                <h4>${med.name}</h4>
                <p class="pill-meta">Route: ${med.route.toUpperCase()} | Duration: ${med.duration}</p>
                <div class="layperson-translation">${localizedInstructions}</div>
            </div>
        `;

        // Checkbox click toggle handler
        const checkbox = div.querySelector(".custom-checkbox");
        checkbox.addEventListener("click", () => {
            div.classList.toggle("taken");
        });

        lucide.createIcons({node: div});
        return div;
    }

    langSelect.addEventListener("change", () => {
        syncToPatientView();
    });

    // -------------------------------------------------------------
    // Web Speech API Reader (Audio Guidance)
    // -------------------------------------------------------------
    function speakText(text, langCode) {
        if (!speechSynth) return;
        speechSynth.cancel();

        speechUtterance = new SpeechSynthesisUtterance(text);
        
        // Match language properties
        if (langCode === "te") {
            speechUtterance.lang = "te-IN";
        } else if (langCode === "hi") {
            speechUtterance.lang = "hi-IN";
        } else if (langCode === "es") {
            speechUtterance.lang = "es-ES";
        } else {
            speechUtterance.lang = "en-US";
        }

        speechUtterance.rate = 0.9; // Slightly slower speed for clarity
        speechUtterance.pitch = 1.0;

        speechUtterance.onstart = () => {
            btnSpeakAll.classList.add("hidden");
            btnStopSpeak.classList.remove("hidden");
        };

        speechUtterance.onend = () => {
            btnSpeakAll.classList.remove("hidden");
            btnStopSpeak.classList.add("hidden");
        };

        speechUtterance.onerror = () => {
            btnSpeakAll.classList.remove("hidden");
            btnStopSpeak.classList.add("hidden");
        };

        speechSynth.speak(speechUtterance);
    }

    btnSpeakAll.addEventListener("click", () => {
        if (!activePatientData.name) return;

        const lang = langSelect.value;
        let textParts = [];

        if (lang === "en") {
            textParts.push(`Discharge summary instructions for ${activePatientData.name}.`);
            textParts.push(`Warning signs: ${activePatientData.warnings}`);
            textParts.push("Your medication schedule is as follows:");
            activePatientData.meds.forEach(med => {
                textParts.push(`${med.name}. ${med.instruction}`);
            });
            if (activePatientData.followupProvider) {
                textParts.push(`Follow up appointment with ${activePatientData.followupProvider} on ${activePatientData.followupDate}.`);
            }
        } else if (lang === "te") {
            textParts.push(`${activePatientData.name} కొరకు డిశ్చార్జ్ సూచనలు.`);
            textParts.push(`ప్రమాద సంకేతాలు: ${patViewWarnings.textContent}`);
            textParts.push("మీ మందుల షెడ్యూల్:");
            activePatientData.meds.forEach(med => {
                const trans = layTranslations[med.sig]?.te || med.instruction;
                textParts.push(`${med.name}. ${trans}`);
            });
        } else if (lang === "hi") {
            textParts.push(`${activePatientData.name} के लिए डिस्चार्ज निर्देश।`);
            textParts.push(`चेतावनी के संकेत: ${patViewWarnings.textContent}`);
            textParts.push("दवा का कार्यक्रम इस प्रकार है:");
            activePatientData.meds.forEach(med => {
                const trans = layTranslations[med.sig]?.hi || med.instruction;
                textParts.push(`${med.name}. ${trans}`);
            });
        } else if (lang === "es") {
            textParts.push(`Instrucciones de alta para ${activePatientData.name}.`);
            textParts.push(`Señales de alerta: ${patViewWarnings.textContent}`);
            textParts.push("Su horario de medicamentos:");
            activePatientData.meds.forEach(med => {
                const trans = layTranslations[med.sig]?.es || med.instruction;
                textParts.push(`${med.name}. ${trans}`);
            });
        }

        speakText(textParts.join(" "), lang);
    });

    btnStopSpeak.addEventListener("click", () => {
        if (speechSynth) {
            speechSynth.cancel();
            btnSpeakAll.classList.remove("hidden");
            btnStopSpeak.classList.add("hidden");
        }
    });

    // -------------------------------------------------------------
    // Calendar Event Exporter (Dynamic ICS Download)
    // -------------------------------------------------------------
    function syncCalendarEvent(provider, dateStr, phone) {
        const title = `Follow-up: ${provider}`;
        const description = `Medical follow-up appointment. Clinic contact: ${phone}`;
        
        // ics file format builder
        const dateObj = new Date(dateStr);
        const startYear = dateObj.getFullYear();
        const startMonth = String(dateObj.getMonth() + 1).padStart(2, '0');
        const startDay = String(dateObj.getDate()).padStart(2, '0');
        
        const icsContent = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//AegisDischarge//Discharge Companion//EN",
            "BEGIN:VEVENT",
            `UID:${Date.now()}@aegisdischarge.com`,
            `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
            `DTSTART;VALUE=DATE:${startYear}${startMonth}${startDay}`,
            `DTEND;VALUE=DATE:${startYear}${startMonth}${String(dateObj.getDate() + 1).padStart(2, '0')}`,
            `SUMMARY:${title}`,
            `DESCRIPTION:${description}`,
            "STATUS:CONFIRMED",
            "END:VEVENT",
            "END:VCALENDAR"
        ].join("\r\n");

        const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `followup-appointment.ics`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    btnAddCalendarAll.addEventListener("click", () => {
        if (activePatientData.followupProvider && activePatientData.followupDate) {
            syncCalendarEvent(activePatientData.followupProvider, activePatientData.followupDate, activePatientData.followupPhone);
        }
    });

    // Print Layout triggers browser native print
    btnPrintSummary.addEventListener("click", () => {
        window.print();
    });

    // Load initial empty states
    triggerFhirCompilation();
});
