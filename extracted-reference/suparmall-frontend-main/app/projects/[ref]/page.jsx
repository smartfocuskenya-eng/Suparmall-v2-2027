import ProjectDetail from '@/components/projects/ProjectDetail';

export const dynamicParams = true;

export async function generateMetadata({ params }) {
    const { ref } = await params;
    return {
        title: `${ref} — Project tender / job brief · Suparmall`,
        description: 'Project tenders and job briefs posted by Suparmall providers — bid with your price and programme; award by competence.',
    };
}

export default async function ProjectPage({ params }) {
    const {ref} = await params;
    return <ProjectDetail projRef={ref}/>
}