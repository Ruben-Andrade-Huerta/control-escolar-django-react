import api from '../api/axios';

export const fetchAlumnos = async () => {
    try{
        const response = await api.get('gestion/alumnos/');
        // console.log(response.data);
        let alumnos = response.data
        console.log(alumnos.length)
        return response.data;
    } catch (error){
        console.error('Error al obtener la lista de alumnos', error);
        throw(error);
    }
}


// Alumnos de un solo grupo: GET gestion/alumnos/?grupo=<id>
export const fetchAlumnosDeGrupo = async (grupoId) => {
    try {
        const response = await api.get('gestion/alumnos/', {
            params: { grupo: grupoId },
        });
        return response.data;
    } catch (error) {
        console.error('Error al obtener los alumnos del grupo', error);
        throw error;
    }
}
