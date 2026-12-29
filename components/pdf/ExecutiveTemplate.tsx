import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image } from '@react-pdf/renderer';
import { type ResumeData } from '../builder/ResumeForm';

export type PaperSize = 'LETTER' | 'A4';

const styles = StyleSheet.create({
  page: {
    paddingTop: 34,
    paddingBottom: 34,
    paddingHorizontal: 38,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#111111',
    lineHeight: 1.4,
  },
  header: {
    flexDirection: 'row',
    marginBottom: 14,
    borderBottomWidth: 1.2,
    borderBottomColor: '#111111',
    paddingBottom: 10,
  },
  headerLeftFull: {
    width: '100%',
  },
  headerLeftWithPhoto: {
    width: '80%',
    paddingRight: 16,
    justifyContent: 'center',
  },
  headerRight: {
    width: '20%',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  name: {
    fontSize: 20,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 3,
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 11,
    color: '#333333',
    marginBottom: 6,
  },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    fontSize: 9,
    color: '#333333',
  },
  profileImage: {
    width: 68,
    height: 68,
    objectFit: 'cover',
    borderRadius: 4,
  },
  sectionHeader: {
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: '#222222',
    paddingBottom: 3,
    marginBottom: 7,
    marginTop: 12,
  },
  sectionTitleText: {
    fontSize: 10.5,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: '#111111',
  },
  itemBlock: {
    marginBottom: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 2,
  },
  itemTitle: {
    fontSize: 10.5,
    fontWeight: 'bold',
    flexShrink: 1,
    paddingRight: 8,
  },
  dateRange: {
    fontSize: 9.5,
    color: '#333333',
    textAlign: 'right',
  },
  companyName: {
    fontSize: 10,
    fontStyle: 'italic',
    color: '#222222',
    marginBottom: 3,
  },
  bulletPoint: {
    flexDirection: 'row',
    marginBottom: 2.5,
  },
  bulletGlyph: {
    width: 10,
    fontSize: 10,
  },
  bulletContent: {
    flex: 1,
    fontSize: 9.8,
  },
  summaryText: {
    fontSize: 9.8,
    color: '#1a1a1a',
    marginBottom: 4,
  },
  skillsLine: {
    fontSize: 9.8,
    lineHeight: 1.45,
    color: '#1a1a1a',
  },
  metaLine: {
    fontSize: 9,
    color: '#333333',
    marginBottom: 2,
  },
});

/** Strip any leading bullet character so tailored text never renders "• •". */
function stripLeadingBullet(raw: string): string {
  return raw.replace(/^(?:[•\-*▪◦‣–—]+\s*)+/, '').trim();
}

const BulletPoint = ({ children }: { children: string }) => {
  const clean = stripLeadingBullet(children);
  if (!clean) return null;
  return (
    <View style={styles.bulletPoint}>
      <Text style={styles.bulletGlyph}>•</Text>
      <Text style={styles.bulletContent}>{clean}</Text>
    </View>
  );
};

export const ExecutiveTemplate = ({
  data,
  paperSize = 'LETTER',
}: {
  data: ResumeData;
  paperSize?: PaperSize;
}) => {
  const safeData = data ?? ({} as ResumeData);
  const experience = Array.isArray(safeData.experience) ? safeData.experience : [];
  const education = Array.isArray(safeData.education) ? safeData.education : [];
  const projects = Array.isArray(safeData.projects) ? safeData.projects : [];
  const certifications = Array.isArray(safeData.certifications) ? safeData.certifications : [];

  const contactItems = [
    safeData.email,
    safeData.phone,
    safeData.linkedin,
    safeData.portfolio,
  ].filter((item): item is string => Boolean(item && item.trim()));

  // Only render a photo when the user explicitly uploaded a local data URL (never fetch external Gravatar!)
  const hasLocalPhoto =
    typeof safeData.profilePhoto === 'string' &&
    safeData.profilePhoto.startsWith('data:image/');

  const skillsList = (safeData.skills || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const regional = safeData.includeRegionalProfile ? safeData.personalProfile : undefined;
  const regionalEntries = regional
    ? [
        regional.nationality && `Nationality: ${regional.nationality}`,
        regional.dateOfBirth && `Date of Birth: ${regional.dateOfBirth}`,
        regional.gender && `Gender: ${regional.gender}`,
        regional.maritalStatus && `Marital Status: ${regional.maritalStatus}`,
        regional.fatherName && `Father's Name: ${regional.fatherName}`,
        regional.motherName && `Mother's Name: ${regional.motherName}`,
        regional.address && `Address: ${regional.address}`,
      ].filter((v): v is string => Boolean(v))
    : [];

  return (
    <Document title={safeData.fullName ? `${safeData.fullName} — Resume` : 'ATS Resume'}>
      <Page size={paperSize} style={styles.page}>
        {/* Single-Column ATS Header (optional opt-in photo only if uploaded locally) */}
        <View style={styles.header}>
          <View style={hasLocalPhoto ? styles.headerLeftWithPhoto : styles.headerLeftFull}>
            <Text style={styles.name}>{safeData.fullName || 'Your Name'}</Text>
            {safeData.professionalTitle ? (
              <Text style={styles.title}>{safeData.professionalTitle}</Text>
            ) : null}
            {contactItems.length > 0 && (
              <View style={styles.contactRow}>
                <Text>{contactItems.join('  |  ')}</Text>
              </View>
            )}
          </View>
          {hasLocalPhoto && safeData.profilePhoto && (
            <View style={styles.headerRight}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image style={styles.profileImage} src={safeData.profilePhoto} />
            </View>
          )}
        </View>

        {/* Professional Summary */}
        {safeData.summary ? (
          <View>
            <View style={[styles.sectionHeader, { marginTop: 4 }]}>
              <Text style={styles.sectionTitleText}>Professional Summary</Text>
            </View>
            <Text style={styles.summaryText}>{safeData.summary}</Text>
          </View>
        ) : null}

        {/* Work Experience */}
        {experience.length > 0 && (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleText}>Work Experience</Text>
            </View>
            {experience.map((exp, i) => (
              <View key={i} style={styles.itemBlock} wrap={false}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{exp.role || 'Role'}</Text>
                  {exp.startDate || exp.endDate ? (
                    <Text style={styles.dateRange}>
                      {exp.startDate}
                      {exp.startDate && exp.endDate ? ' – ' : ''}
                      {exp.endDate}
                    </Text>
                  ) : null}
                </View>
                {exp.company ? <Text style={styles.companyName}>{exp.company}</Text> : null}
                {exp.description ? (
                  <View>
                    {exp.description
                      .split('\n')
                      .map((line, idx) =>
                        line.trim() ? <BulletPoint key={idx}>{line.trim()}</BulletPoint> : null,
                      )}
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Projects */}
        {projects.length > 0 && (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleText}>Projects</Text>
            </View>
            {projects.map((proj, i) => (
              <View key={i} style={styles.itemBlock} wrap={false}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{proj.title}</Text>
                  {proj.link ? <Text style={styles.dateRange}>{proj.link}</Text> : null}
                </View>
                {proj.techStack ? (
                  <Text style={styles.companyName}>{proj.techStack}</Text>
                ) : null}
                {proj.description ? (
                  <View>
                    {proj.description
                      .split('\n')
                      .map((line, idx) =>
                        line.trim() ? <BulletPoint key={idx}>{line.trim()}</BulletPoint> : null,
                      )}
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Core Skills — ATS-safe single-column linear flow (Workday/Taleo safe) */}
        {skillsList.length > 0 && (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleText}>Skills</Text>
            </View>
            <Text style={styles.skillsLine}>{skillsList.join('  •  ')}</Text>
          </View>
        )}

        {/* Education */}
        {education.length > 0 && (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleText}>Education</Text>
            </View>
            {education.map((edu, i) => (
              <View key={i} style={{ marginBottom: 5 }} wrap={false}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>{edu.degree || edu.school}</Text>
                  {edu.startDate || edu.endDate ? (
                    <Text style={styles.dateRange}>
                      {edu.startDate}
                      {edu.startDate && edu.endDate ? ' – ' : ''}
                      {edu.endDate}
                    </Text>
                  ) : null}
                </View>
                {edu.degree && edu.school ? (
                  <Text style={styles.companyName}>{edu.school}</Text>
                ) : null}
                {edu.description ? (
                  <Text style={styles.metaLine}>{edu.description}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleText}>Certifications</Text>
            </View>
            {certifications.map((cert, i) => (
              <View key={i} style={styles.rowBetween}>
                <Text style={styles.metaLine}>
                  <Text style={{ fontWeight: 'bold' }}>{cert.name}</Text>
                  {cert.issuer ? ` — ${cert.issuer}` : ''}
                </Text>
                {cert.date ? <Text style={styles.dateRange}>{cert.date}</Text> : null}
              </View>
            ))}
          </View>
        )}

        {/* Optional Regional CV Profile (rendered ONLY when explicitly toggled on) */}
        {regionalEntries.length > 0 && (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleText}>Personal Details</Text>
            </View>
            <Text style={styles.skillsLine}>{regionalEntries.join('  |  ')}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
};
